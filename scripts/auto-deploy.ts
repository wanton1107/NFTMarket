/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-18 08:11:04
 * @FilePath: /NFTMarket/scripts/auto-deploy.ts
 * @Description:
 */
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const MyContractV1 = await ethers.getContractFactory("MyContractV1");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
