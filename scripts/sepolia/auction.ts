/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-26 15:35:10
 * @FilePath: /NFTMarket/scripts/sepolia/auction.ts
 * @Description:
 */
import type { AddressLike, BigNumberish } from "ethers";
import { Contract, Interface } from "ethers";
import { network } from "hardhat";

const { ethers } = await network.connect();

const linkErc20Iface = new Interface([
  "function approve(address spender,uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
]);

const SEPOLIA_CHAIN_ID = 11155111n;

async function sepoliaGasOverrides(): Promise<
  { maxFeePerGas: bigint; maxPriorityFeePerGas: bigint } | undefined
> {
  const { chainId } = await ethers.provider.getNetwork();
  if (chainId !== SEPOLIA_CHAIN_ID) return undefined;
  const fd = await ethers.provider.getFeeData();
  const bump = (x: bigint | null) => (x != null ? (x * 25n) / 10n : null);
  return {
    maxFeePerGas: bump(fd.maxFeePerGas) ?? ethers.parseUnits("100", "gwei"),
    maxPriorityFeePerGas:
      bump(fd.maxPriorityFeePerGas) ?? ethers.parseUnits("4", "gwei"),
  };
}

async function withSepoliaGas<T extends Record<string, unknown>>(
  extra?: T,
): Promise<T & { maxFeePerGas?: bigint; maxPriorityFeePerGas?: bigint }> {
  const g = await sepoliaGasOverrides();
  return { ...(extra ?? {}), ...g } as T & {
    maxFeePerGas?: bigint;
    maxPriorityFeePerGas?: bigint;
  };
}

const ethOracle = "0x694AA1769357215DE4FAC081bf1f309aDC325306";
const nft = "0x7C51100518fF2a4b6332d817E9195D20b43B3949";
const link = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const linkOracle = "0xc59E3633BAAC79493d908e63626716e204A45EdF";
const nftAuctionImplementation = "0x40E521f66d4aB64473294395Fd11eC34A5829D8a";
const nftAuctionProxy = "0xa95B8411ce35D26Bf510C377B11780AF589dbe56";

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
  const [user1, user2, user3] = await ethers.getSigners();
  const gas = (await sepoliaGasOverrides()) ?? {};
  const auctionContract = await ethers.getContractAt(
    "NFTAuction",
    nftAuctionProxy,
  );
  await (
    await auctionContract.setOracle(ethers.ZeroAddress, ethOracle, gas)
  ).wait();
  await (await auctionContract.setOracle(link, linkOracle, gas)).wait();

  // 配置NFT
  const nftContract = await ethers.getContractAt("NiuMaNFT", nft);
  await (
    await nftContract
      .connect(user1)
      .safeMint(
        user1.address,
        "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
        gas,
      )
  ).wait();
  await (
    await nftContract
      .connect(user1)
      .safeMint(
        user1.address,
        "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhu",
        gas,
      )
  ).wait();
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
  const [user1, user2, user3] = await ethers.getSigners();
  const gas = (await sepoliaGasOverrides()) ?? {};
  // await setBaseData();

  const nftContract = await ethers.getContractAt("NiuMaNFT", nft);
  const auctionContract = await ethers.getContractAt(
    "NFTAuction",
    nftAuctionProxy,
  );
  const auctionAddr = await auctionContract.getAddress();
  const tokenId = 0n;

  await (
    await nftContract
      .connect(user1)
      .setApprovalForAll(nftAuctionProxy, true, gas)
  ).wait();

  // 起拍价参数为「美元整数」，合约内存为 *1e8；支付币种为 LINK（上架后 ERC20 出价须为 LINK + approve）
  const listedAuctionId = await auctionContract.auctionId();
  await (
    await auctionContract
      .connect(user1)
      .startBid(nft, tokenId, 1, 3600, link, gas)
  ).wait();
  console.log(
    "拍卖品上架完成，auctionId:",
    String(listedAuctionId),
    "nftId:",
    String(tokenId),
  );

  let auction = await auctionContract.auctions(listedAuctionId);
  logAuction(listedAuctionId, auction);

  // user2：LINK 出价（18 decimals，需先 faucet LINK 再 approve）
  const linkBidAmount = ethers.parseEther("0.25");
  const linkAsUser2 = new Contract(link, linkErc20Iface, user2);
  const linkBal = await linkAsUser2.balanceOf(user2.address);
  if (linkBal < linkBidAmount) {
    throw new Error(
      `user2 LINK 不足：需要 ≥ ${ethers.formatEther(
        linkBidAmount,
      )} LINK，当前 ${ethers.formatEther(
        linkBal,
      )}。请从水龙头领取 Sepolia LINK。`,
    );
  }
  console.log("user2 LINK 出价：", ethers.formatEther(linkBidAmount), "LINK");
  await (await linkAsUser2.approve(auctionAddr, linkBidAmount, gas)).wait();
  await (
    await auctionContract
      .connect(user2)
      .bid(listedAuctionId, linkBidAmount, gas)
  ).wait();
  auction = await auctionContract.auctions(listedAuctionId);
  logAuction(listedAuctionId, auction);

  // user3：ETH 出价（msg.value == amount），美元计价需高于当前最高 LINK 出价
  const ethBidAmount = ethers.parseEther("0.02");
  console.log("user3 ETH 出价：", ethers.formatEther(ethBidAmount), "ETH");
  await (
    await auctionContract
      .connect(user3)
      .bid(
        listedAuctionId,
        ethBidAmount,
        await withSepoliaGas({ value: ethBidAmount }),
      )
  ).wait();
  auction = await auctionContract.auctions(listedAuctionId);
  logAuction(listedAuctionId, auction);
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
