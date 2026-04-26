/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-23 11:27:20
 * @FilePath: /NFTMarket/ignition/modules/TransparentNFTAuction.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("TransparentNFTAuctionModule", (m) => {
  const owner = m.getAccount(0);
  const nftAuctionImplementation = m.contract("NFTAuction", [], {
    id: "NFTAuctionImplementation",
  });
  const nftAuctionProxy = m.contract(
    "TransparentUpgradeableProxy",
    [
      nftAuctionImplementation,
      owner,
      m.encodeFunctionCall(nftAuctionImplementation, "initialize", [owner]),
    ],
    {
      id: "NFTAuctionProxy",
    },
  );

  return { nftAuctionProxy };
});
