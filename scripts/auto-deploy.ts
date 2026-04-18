/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-18 08:11:04
 * @FilePath: /NFTMarket/scripts/auto-deploy.ts
 * @Description:
 */
import "@openzeppelin/hardhat-upgrades";
import { network, upgrades } from "hardhat";

const INITIAL_VALUE = 100n;

const { ethers } = await network.connect();

async function main() {
  const MyContractV1 = await ethers.getContractFactory("MyContractV1");
  const proxy = await upgrades.deployProxy(MyContractV1, [INITIAL_VALUE], {
    initializer: "initialize",
    kind: "transparent",
  });

  await proxy.waitForDeployment();

  const proxyAddress = await proxy.getAddress();
  const value = await proxy.value();

  console.log("proxyAddress:", proxyAddress);
  console.log("value:", value.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
