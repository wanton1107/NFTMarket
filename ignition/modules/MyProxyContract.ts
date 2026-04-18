/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-18 10:02:58
 * @FilePath: /NFTMarket/ignition/modules/MyProxyContract.ts
 * @Description:
 */
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("MyTransparentProxyModule", (m) => {
  const admin = m.getAccount(0);
  const myContractV1Implementation = m.contract("MyContractV1", [], {
    id: "MyContractV1Implementation",
  });

  const initData = m.encodeFunctionCall(
    myContractV1Implementation,
    "initialize",
    [222n],
  );

  const proxy = m.contract(
    "TransparentUpgradeableProxy",
    [myContractV1Implementation, admin, initData],
    {
      id: "MyTransparentUpgradeableProxy",
    },
  );

  const myContractV1Proxy = m.contractAt("MyContractV1", proxy, {
    id: "MyContractV1Proxy",
  });

  return { myContractV1Implementation, proxy, myContractV1Proxy };
});
