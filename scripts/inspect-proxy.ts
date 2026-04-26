/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 21:37:58
 * @FilePath: /NFTMarket/scripts/inspect-proxy.ts
 * @Description:
 */
/*
 * @Description: 查看 TransparentUpgradeableProxy 当前状态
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
  const proxyAddress = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";

  const implementationAddress = await readAddressFromSlot(
    proxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const proxyAdminAddress = await readAddressFromSlot(
    proxyAddress,
    ERC1967_ADMIN_SLOT,
  );

  const ProxyAdmin = await ethers.getContractFactory("ProxyAdmin");
  const proxyAdmin = ProxyAdmin.attach(proxyAdminAddress);

  console.log("proxyAddress:", proxyAddress);
  console.log("implementationAddress:", implementationAddress);
  console.log("proxyAdminAddress:", proxyAdminAddress);
  console.log("proxyAdmin owner:", await proxyAdmin.owner());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
