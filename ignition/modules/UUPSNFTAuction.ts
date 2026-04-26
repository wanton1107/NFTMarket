/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-26 14:54:38
 * @FilePath: /NFTMarket/ignition/modules/UUPSNFTAuction.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("UUPSNFTAuctionModule", (m) => {
  const owner = m.getAccount(0);
  const uupsNftAuctionV1Implementation = m.contract("UUPSNFTAuctionV1", [], {
    id: "UUPSNFTAuctionV1Implementation",
  });

  const initData = m.encodeFunctionCall(
    uupsNftAuctionV1Implementation,
    "initialize",
    [owner],
  );

  const proxy = m.contract(
    "ERC1967Proxy",
    [uupsNftAuctionV1Implementation, initData],
    {
      id: "UUPSNFTAuctionV1Proxy",
    },
  );

  const uupsNftAuctionV1Proxy = m.contractAt("UUPSNFTAuctionV1", proxy, {
    id: "UUPSNFTAuctionV1ProxyAsV1",
  });

  const uupsNftAuctionV2Implementation = m.contract("UUPSNFTAuctionV2", [], {
    id: "UUPSNFTAuctionV2Implementation",
  });

  return {
    uupsNftAuctionV1Implementation,
    proxy,
    uupsNftAuctionV1Proxy,
    uupsNftAuctionV2Implementation,
  };
});
