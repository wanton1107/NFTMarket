/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 20:42:47
 * @FilePath: /NFTMarket/scripts/upgrade.ts
 * @Description:
 */
import { network } from "hardhat";

const { ethers } = await network.connect();
const ERC1967_IMPLEMENTATION_SLOT =
  "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
const ERC1967_ADMIN_SLOT =
  "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";

async function readAddressFromSlot(
  contractAddress: string,
  slot: string,
): Promise<string> {
  const rawValue = await ethers.provider.getStorage(contractAddress, slot);
  return ethers.getAddress(ethers.dataSlice(rawValue, 12));
}

async function main() {
  const [owner] = await ethers.getSigners();
  // 相关地址
  const proxyAddress = "0x7a2088a1bFc9d81c55368AE168C2C02570cB814F";

  // 部署V2
  const MyContractV2 = await ethers.getContractFactory("MyContractV2");
  const logicV2 = await MyContractV2.deploy();
  await logicV2.waitForDeployment();
  const logicV2Address = await logicV2.getAddress();
  console.log("logicV2Address:", logicV2Address);

  const currentImplementation = await readAddressFromSlot(
    proxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const proxyAdminAddress = await readAddressFromSlot(
    proxyAddress,
    ERC1967_ADMIN_SLOT,
  );
  console.log("currentImplementation:", currentImplementation);
  console.log("proxyAdminAddress:", proxyAdminAddress);

  const ProxyAdmin = await ethers.getContractFactory("ProxyAdmin");
  const proxyAdmin = ProxyAdmin.attach(proxyAdminAddress).connect(owner);
  console.log("proxyAdmin owner:", await proxyAdmin.owner());

  const migrateData = MyContractV2.interface.encodeFunctionData("migrate", [2n]);

  const tx = await proxyAdmin.upgradeAndCall(
    proxyAddress,
    logicV2Address,
    migrateData,
  );
  await tx.wait();
  console.log("upgrade to V2");

  const logicV2Contract = MyContractV2.attach(proxyAddress);
  const upgradedImplementation = await readAddressFromSlot(
    proxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const value = await logicV2Contract.value();
  console.log("value:", value.toString());
  const version = await logicV2Contract.version();
  console.log("version:", version.toString());
  console.log("upgradedImplementation:", upgradedImplementation);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
