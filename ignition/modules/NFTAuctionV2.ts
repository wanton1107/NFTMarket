/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-23 11:39:11
 * @FilePath: /NFTMarket/ignition/modules/NFTAuctionV2.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("NFTAuctionV2Module", (m) => {
  const nftAuctionV2Implementation = m.contract("NFTAuctionV2", [], {
    id: "NFTAuctionV2",
  });

  return { nftAuctionV2Implementation };
});
