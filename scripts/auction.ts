/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-26 15:35:10
 * @FilePath: /NFTMarket/scripts/auction.ts
 * @Description:
 */
import type { AddressLike, BigNumberish } from "ethers";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.connect();
const ethOracle = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const nft = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
const usdc = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const usdcOracle = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";
const nftAuctionImplementation = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
const nftAuctionProxy = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";

interface Auction {
  nft: AddressLike;
  nftId: BigNumberish;
  startingPriceInDollars: BigNumberish;
  duration: BigNumberish;
  seller: AddressLike;
  startTime: BigNumberish;
  highestBid: BigNumberish;
  highestBidInDollars: BigNumberish;
  highestBidder: AddressLike;
  highestBidToken: AddressLike;
  paymentToken: AddressLike;
}

function logAuction(auctionId: BigNumberish, auction: Auction) {
  console.log("auctionId:", String(auctionId));
  // 使用方框把auction信息包裹
  console.log("┌──────────────────────────────────────────────────────┐");
  console.log(`│ Auction Information ${auctionId} │`);
  console.log("├──────────────────────────────────────────────────────┤");
  console.log(`│ NFT: ${auction.nft} │`);
  console.log(`│ NFT ID: ${auction.nftId} │`);
  console.log(`│ Starting Price: ${auction.startingPriceInDollars} │`);
  console.log(`│ Duration: ${auction.duration} │`);
  console.log(`│ Seller: ${auction.seller} │`);
  console.log(`│ Start Time: ${auction.startTime} │`);
  console.log(`│ Highest Bid: ${auction.highestBid} │`);
  console.log(`│ Highest Bid In Dollars: ${auction.highestBidInDollars} │`);
  console.log(`│ Highest Bidder: ${auction.highestBidder} │`);
  console.log(`│ Highest Bid Token: ${auction.highestBidToken} │`);
  console.log(`│ Payment Token: ${auction.paymentToken} │`);
  console.log("└──────────────────────────────────────────────────────┘");
}

async function setBaseData() {
  console.log("------- 基础信息配置 -------");

  const auctionContract = await ethers.getContractAt(
    "NFTAuction",
    nftAuctionProxy,
  );
  // 配置预言机
  await auctionContract.setOracle(ethers.ZeroAddress, ethOracle);
  await auctionContract.setOracle(usdc, usdcOracle);
  // 配置代币
  const tokenContract = await ethers.getContractAt("MyToken", usdc);
  const signers = await ethers.getSigners();
  const [owner, user1, user2, user3] = signers;
  await tokenContract.connect(owner).mint(user1.address, 1e8);
  await tokenContract.connect(owner).mint(user2.address, 1e8);
  await tokenContract.connect(owner).mint(user3.address, 1e8);
  await tokenContract.connect(user1).approve(auctionContract.getAddress(), 1e8);
  await tokenContract.connect(user2).approve(auctionContract.getAddress(), 1e8);
  await tokenContract.connect(user3).approve(auctionContract.getAddress(), 1e8);
  console.log("代币配置完成：");
  console.log(
    "user1:",
    user1.address,
    "balance:",
    await tokenContract.balanceOf(user1.address),
  );
  console.log(
    "user2:",
    user2.address,
    "balance:",
    await tokenContract.balanceOf(user2.address),
  );
  console.log(
    "user3:",
    user3.address,
    "balance:",
    await tokenContract.balanceOf(user3.address),
  );
  // 配置NFT
  const nftContract = await ethers.getContractAt("NiuMaNFT", nft);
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
  console.log("NFT配置完成：");
  console.log(
    "user1:",
    user1.address,
    "balance:",
    await nftContract.balanceOf(user1.address),
  );
  console.log(
    "user2:",
    user2.address,
    "balance:",
    await nftContract.balanceOf(user2.address),
  );
  console.log(
    "user3:",
    user3.address,
    "balance:",
    await nftContract.balanceOf(user3.address),
  );
  console.log("------- 基础信息配置 完成 -------");
}
async function main() {
  const [owner, user1, user2, user3] = await ethers.getSigners();
  await setBaseData();
  const nftContract = await ethers.getContractAt("NiuMaNFT", nft);
  await nftContract.connect(user1).setApprovalForAll(nftAuctionProxy, true);
  // 上架拍卖品
  const auctionContract = await ethers.getContractAt(
    "NFTAuction",
    nftAuctionProxy,
  );
  // 1美元上架拍卖品，相当于1e6代币
  await auctionContract.connect(user1).startBid(nft, 0, 1, 3600, usdc);
  console.log("拍卖品上架完成：");
  let auction = await auctionContract.auctions(0);
  logAuction(0, auction);

  // Token出价
  console.log("用户2出价：");
  await auctionContract.connect(user2).bid(0, 2e6);
  auction = await auctionContract.auctions(0);
  logAuction(0, auction);

  // ETH出价
  console.log("用户3出价：");
  const amount = 2n * 10n ** 15n;
  await auctionContract.connect(user3).bid(0, amount, { value: amount });
  auction = await auctionContract.auctions(0);
  logAuction(0, auction);
  await networkHelpers.time.increase(3600);
  await auctionContract.connect(user1).endBid(0);
  const res = await auctionContract.connect(user1).isEnded(0);
  console.log("拍卖是否结束：", res);
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
