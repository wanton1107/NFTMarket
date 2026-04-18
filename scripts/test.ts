/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 18:28:13
 * @FilePath: /NFTMarket/scripts/test.ts
 * @Description:
 */
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const MyContractV1 = await ethers.getContractAt(
    "MyContractV1",
    "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  );
  const value = await MyContractV1.value();
  await MyContractV1.setValue(value + 1n);
  const value2 = await MyContractV1.value();
  console.log("value:", value2.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
