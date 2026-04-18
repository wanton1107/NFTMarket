/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 17:51:37
 * @FilePath: /NFTMarket/scripts/manual-deploy.ts
 * @Description: 手动部署合约
 */
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [owner] = await ethers.getSigners();
  // 部署合约V1
  const MyContractV1 = await ethers.getContractFactory("MyContractV1");
  const logicV1 = await MyContractV1.deploy();
  await logicV1.waitForDeployment();
  await logicV1.initialize(100);
  const logicV1Address = await logicV1.getAddress();
  const currentValue = await logicV1.value();
  console.log("logicV1Address:", logicV1Address);
  console.log("logicV1 value:", currentValue.toString());

  // 初始化数据
  const initData = MyContractV1.interface.encodeFunctionData("initialize", [
    999n,
  ]);
  console.log("initData:", initData);
  // 部署TransparentUpgradeableProxy
  const TransparentUpgradeableProxy = await ethers.getContractFactory(
    "TransparentUpgradeableProxy",
  );
  const transparentUpgradeableProxy = await TransparentUpgradeableProxy.deploy(
    logicV1Address,
    owner.getAddress(),
    initData,
  );
  await transparentUpgradeableProxy.waitForDeployment();
  const transparentUpgradeableProxyAddress =
    await transparentUpgradeableProxy.getAddress();
  console.log(
    "transparentUpgradeableProxyAddress:",
    transparentUpgradeableProxyAddress,
  );

  // const logicV1Contract = MyContractV1.attach("0x959922bE3CAee4b8Cd9a407cc3ac1C251C2007B1");
  // const value = await logicV1Contract.value();
  // console.log("value:", value.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
