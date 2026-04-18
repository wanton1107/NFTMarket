/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-17 17:51:37
 * @FilePath: /NFTMarket/scripts/manual-deploy.ts
 * @Description: 手动部署合约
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
  // 部署合约V1
  const MyContractV1 = await ethers.getContractFactory("MyContractV1");
  const logicV1 = await MyContractV1.deploy();
  await logicV1.waitForDeployment();
  const logicV1Address = await logicV1.getAddress();
  console.log("logicV1Address:", logicV1Address);

  // 初始化数据
  const initData = MyContractV1.interface.encodeFunctionData("initialize", [
    100n,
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
  const implementationAddress = await readAddressFromSlot(
    transparentUpgradeableProxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const proxyAdminAddress = await readAddressFromSlot(
    transparentUpgradeableProxyAddress,
    ERC1967_ADMIN_SLOT,
  );
  const ProxyAdmin = await ethers.getContractFactory("ProxyAdmin");
  const proxyAdmin = ProxyAdmin.attach(proxyAdminAddress);
  const proxiedV1 = MyContractV1.attach(transparentUpgradeableProxyAddress);
  const proxiedValue = await proxiedV1.value();

  console.log(
    "proxyAddress:",
    transparentUpgradeableProxyAddress,
  );
  console.log("implementationAddress:", implementationAddress);
  console.log("proxyAdminAddress:", proxyAdminAddress);
  console.log("proxyAdmin owner:", await proxyAdmin.owner());
  console.log("proxy value:", proxiedValue.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
