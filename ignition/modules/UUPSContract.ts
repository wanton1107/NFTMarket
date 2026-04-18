/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-18 17:37:36
 * @FilePath: /NFTMarket/ignition/modules/UUPSContract.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("UUPSContract", (m) => {
  const admin = m.getAccount(0);
  const initValue = 111n;

  const contractV1 = m.contract("UUPSContractV1", [], {
    id: "UUPSContractV1",
  });

  // 初始数据
  const initData = m.encodeFunctionCall(contractV1, "initialize", [initValue]);

  // 部署代理合约
  const proxy = m.contract("ERC1967Proxy", [contractV1, initData], {
    id: "UUPSContractProxy",
  });

  const contractV1Proxy = m.contractAt("UUPSContractV1", proxy, {
    id: "UUPSContractV1Proxy",
  });

  const contractV2 = m.contract("UUPSContractV2", [], {
    id: "UUPSContractV2",
  });

  return { contractV1, proxy, contractV1Proxy, contractV2 };
});
