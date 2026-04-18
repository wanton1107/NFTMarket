/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 18:28:13
 * @FilePath: /NFTMarket/scripts/test.ts
 * @Description:
 */
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [owner] = await ethers.getSigners();

  const proxyAddress = "0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6";
  // const contractV2Address = "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853";

  // const ContractV1 = await ethers.getContractAt("UUPSContractV1", proxyAddress);
  // const version = await ContractV1.version();
  // console.log("version:", version.toString());
  // const value = await ContractV1.value();
  // console.log("value:", value.toString());

  // console.log("ready to upgrade");
  // // OZ v5 UUPS 已移除 upgradeTo，仅提供 upgradeToAndCall；无升级后调用时传空 calldata
  // const tx = await ContractV1.upgradeToAndCall(contractV2Address, "0x");
  // await tx.wait();
  // console.log("upgrade to V2");

  const ContractV2 = await ethers.getContractAt("UUPSContractV2", proxyAddress);
  const version2 = await ContractV2.version();
  console.log("version:", version2.toString());
  const value2 = await ContractV2.value();
  console.log("value:", value2.toString());

  await ContractV2.deposit({ value: ethers.parseEther("1") });
  const balance = await ContractV2.balances(owner.address);
  console.log("balance:", balance.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
