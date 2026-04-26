import { expect } from "chai";
import { network } from "hardhat";
import type { NFTAuction } from "../types/ethers-contracts/contracts/transparent/NFTAuction.ts";
import NFTAuctionV2Module from "../ignition/modules/NFTAuctionV2.js";
import TransparentNFTAuctionModule from "../ignition/modules/TransparentNFTAuction.js";
import MockContractModule from "../ignition/modules/MockContract.js";
import type { MyToken } from "../types/ethers-contracts/contracts/mocks/MyToken.js";
import type { NiuMaNFT } from "../types/ethers-contracts/contracts/NiuMaNFT.js";
import type { MockOracle } from "../types/ethers-contracts/contracts/mocks/MockOracle.js";

const { ethers, ignition, networkHelpers } = await network.connect();

/** EIP-1967 proxy admin slot (https://eips.ethereum.org/EIPS/eip-1967) */
const ERC1967_ADMIN_SLOT =
  "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";

describe("NFTAuctionTest", function () {
  let nftAuction: NFTAuction;
  let tokenContract: MyToken;
  let nftContract: NiuMaNFT;
  let ethOracle: MockOracle;
  let usdcOracle: MockOracle;

  beforeEach(async function () {
    const [owner, user1] = await ethers.getSigners();
    const mockDeploy = await ignition.deploy(MockContractModule);
    tokenContract = await ethers.getContractAt(
      "MyToken",
      mockDeploy.TokenContract,
    );
    nftContract = await ethers.getContractAt(
      "NiuMaNFT",
      mockDeploy.NFTContract,
    );
    ethOracle = await ethers.getContractAt("MockOracle", mockDeploy.ETHOracle);
    usdcOracle = await ethers.getContractAt(
      "MockOracle",
      mockDeploy.USDCOracle,
    );

    await nftContract
      .connect(owner)
      .safeMint(
        user1.address,
        "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
      );
    await nftContract
      .connect(owner)
      .safeMint(
        user1.address,
        "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhu",
      );

    // 部署NFTAuction合约
    const NFTAuction = await ethers.getContractFactory("NFTAuction");
    const deploy = await ignition.deploy(TransparentNFTAuctionModule);
    const address = await deploy.nftAuctionProxy.getAddress();
    nftAuction = NFTAuction.attach(address);

    await nftAuction.setOracle(
      ethers.ZeroAddress,
      await ethOracle.getAddress(),
    );
    await nftAuction.setOracle(
      await tokenContract.getAddress(),
      await usdcOracle.getAddress(),
    );

    await nftContract
      .connect(user1)
      .setApprovalForAll(await nftAuction.getAddress(), true);
  });

  /** user1（持有 token0）上架；必须 await 上链后再 bid，否则会竞态 */
  async function startBid(auctionId: number) {
    const [, user1] = await ethers.getSigners();
    await (
      await nftAuction
        .connect(user1)
        .startBid(
          await nftContract.getAddress(),
          BigInt(auctionId),
          1n,
          3600n,
          await tokenContract.getAddress(),
        )
    ).wait();
  }

  it("oracle: getPriceInDollars", async function () {
    const ethPrice = await nftAuction.getPriceInDollars(ethers.ZeroAddress);
    expect(ethPrice).to.be.equal(2000e8);
    const usdcPrice = await nftAuction.getPriceInDollars(
      tokenContract.getAddress(),
    );
    expect(usdcPrice).to.be.equal(1e8);
  });

  it("depoly:initializeOnlyOnce", async function () {
    await expect(
      nftAuction.initialize(nftAuction.getAddress()),
    ).to.be.revertedWithCustomError(nftAuction, "InvalidInitialization");
  });

  it("depoly:checkBalance", async function () {
    const [, user] = await ethers.getSigners();
    expect(await nftContract.connect(user).balanceOf(user.address)).to.be.equal(
      2n,
    );
    expect(await nftContract.connect(user).tokenURI(0)).to.be.equal(
      "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
    );
  });

  it("auction:startBid: cannot list NFT you do not own", async function () {
    const [owner] = await ethers.getSigners();
    await expect(
      nftAuction
        .connect(owner)
        .startBid(
          await nftContract.getAddress(),
          0n,
          BigInt(1e8),
          3600n,
          await tokenContract.getAddress(),
        ),
    ).to.be.revert(ethers);
  });

  it("auction: test startBid", async function () {
    const [, user] = await ethers.getSigners();
    await startBid(0);
    expect(await nftAuction.auctionId()).to.be.equal(1n);
    await expect(
      nftAuction
        .connect(user)
        .startBid(
          await nftContract.getAddress(),
          0n,
          BigInt(1e8),
          3600n,
          await tokenContract.getAddress(),
        ),
    ).to.be.revertedWith("NFT already in auction");
  });

  it("auction: test  startIncrementingAuctionId", async function () {
    await startBid(0);
    expect(await nftAuction.auctionId()).to.be.equal(1n);
    await startBid(1);
    expect(await nftAuction.auctionId()).to.be.equal(2n);
  });

  it("auction: test isEnded", async function () {
    const [, user] = await ethers.getSigners();
    await nftAuction
      .connect(user)
      .startBid(
        await nftContract.getAddress(),
        0n,
        1n,
        3600n,
        await tokenContract.getAddress(),
      );
    expect(await nftAuction.isEnded(0n)).to.be.equal(false);
    await networkHelpers.time.increase(3600n);
    expect(await nftAuction.isEnded(0n)).to.be.equal(true);
  });

  it("auction: bid", async function () {
    const [deployer, , bidder] = await ethers.getSigners();
    await startBid(0);
    // bidPriceInDollars = amount * 1e8 / 1e6，需 amount > 1e14 才高于起拍
    const bidAmount = 2n * 10n ** 14n;
    await tokenContract.connect(deployer).mint(bidder.address, bidAmount);
    await tokenContract
      .connect(bidder)
      .approve(await nftAuction.getAddress(), bidAmount);
    await (await nftAuction.connect(bidder).bid(0n, bidAmount)).wait();
    const auction = await nftAuction.auctions(0n);
    expect(auction.highestBidder).to.equal(bidder.address);
    expect(auction.highestBid).to.equal(bidAmount);
  });

  // 测试两种出价方式
  it("auction: test bid result", async function () {
    const [deployer, bidder1, bidder2, bidder3] = await ethers.getSigners();
    const bidAmount1 = 2_000_000n;
    const bidAmount2 = 3_000_000n;
    const bidAmount3 = 2n * 10n ** 15n;
    await tokenContract.connect(deployer).mint(bidder1.address, bidAmount1);
    await tokenContract.connect(deployer).mint(bidder2.address, bidAmount2);
    await tokenContract.connect(deployer).mint(bidder3.address, bidAmount3);
    await tokenContract
      .connect(bidder1)
      .approve(await nftAuction.getAddress(), bidAmount1);
    await tokenContract
      .connect(bidder2)
      .approve(await nftAuction.getAddress(), bidAmount2);
    await tokenContract
      .connect(bidder3)
      .approve(await nftAuction.getAddress(), bidAmount3);
    await startBid(0);
    await nftAuction.connect(bidder1).bid(0n, bidAmount1);
    await nftAuction.connect(bidder2).bid(0n, bidAmount2);
    const bidder3BalanceBefore = await ethers.provider.getBalance(
      bidder3.address,
    );
    await nftAuction
      .connect(bidder3)
      .bid(0n, bidAmount3, { value: bidAmount3 });
    const bidder3BalanceAfter = await ethers.provider.getBalance(
      bidder3.address,
    );
    const auction = await nftAuction.auctions(0n);
    expect(await tokenContract.balanceOf(bidder1.address)).to.equal(bidAmount1);
    expect(await tokenContract.balanceOf(bidder2.address)).to.equal(bidAmount2);
    expect(bidder3BalanceAfter).to.be.lessThanOrEqual(
      bidder3BalanceBefore - bidAmount3,
    );
    expect(auction.highestBidder).to.equal(bidder3.address);
    expect(auction.highestBid).to.equal(bidAmount3);
  });

  it("getVersion: returns 1", async function () {
    expect(await nftAuction.getVersion()).to.be.equal(1n);
  });

  it("getVersionDescription: returns NFTAuction v1.0.0", async function () {
    expect(await nftAuction.getVersionDescription()).to.be.equal(
      "NFTAuction v1.0.0",
    );
  });

  it("upgradeTo: upgrade to V2", async function () {
    const [owner] = await ethers.getSigners();
    const deploy = await ignition.deploy(NFTAuctionV2Module);
    const newImplementation =
      await deploy.nftAuctionV2Implementation.getAddress();
    const proxyAddress = await nftAuction.getAddress();
    const adminSlotValue = await ethers.provider.getStorage(
      proxyAddress,
      ERC1967_ADMIN_SLOT,
    );
    const proxyAdminAddress = ethers.getAddress(
      "0x" + adminSlotValue.slice(-40),
    );
    const proxyAdmin = await ethers.getContractAt(
      "ProxyAdmin",
      proxyAdminAddress,
    );
    const tx = await proxyAdmin
      .connect(owner)
      .upgradeAndCall(proxyAddress, newImplementation, "0x");
    await tx.wait();
    expect(await nftAuction.getVersion()).to.equal(2n);
    expect(await nftAuction.getVersionDescription()).to.equal(
      "NFTAuction v2.0.0",
    );
  });
});
