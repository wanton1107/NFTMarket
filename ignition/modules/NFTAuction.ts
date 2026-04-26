/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-23 11:07:24
 * @FilePath: /NFTMarket/ignition/modules/NFTAuction.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("NFTAuctionModule", (m) => {
  const owner = m.getAccount(0);
  const nftAuction = m.contract("NFTAuction", [], {
    id: "NFTAuction",
    from: owner,
  });

  return { nftAuction };
});
