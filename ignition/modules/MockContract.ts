/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-23 14:08:12
 * @FilePath: /NFTMarket/ignition/modules/MockContract.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("MockContractModule", (m) => {
  const owner = m.getAccount(0);
  const TokenContract = m.contract("MyToken", ["USDC", "USDC", 6, 10e12], {
    id: "USDC",
  });

  const NFTContract = m.contract("NiuMaNFT", [owner], {
    id: "NiuMaNFT",
  });

  const ETHOracle = m.contract("MockOracle", [2000e8], {
    id: "ETHOracle",
  });

  const USDCOracle = m.contract("MockOracle", [1e8], {
    id: "USDCOracle",
  });
  return {
    TokenContract,
    NFTContract,
    ETHOracle,
    USDCOracle,
  };
});
