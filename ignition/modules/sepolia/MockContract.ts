/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-23 14:08:12
 * @FilePath: /NFTMarket/ignition/sepolia/MockContract.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("MockContractModule", (m) => {
  const owner = "0x8d71Dd6cec59F41Be927cFC2Dfe25564324aEA1A";

  const NFTContract = m.contract("NiuMaNFT", [owner], {
    id: "NiuMaNFT",
  });

  return {
    NFTContract,
  };
});
