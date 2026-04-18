/*
 * @Description: 升级 Ignition 部署的 transparent proxy
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { network } from "hardhat";

const { ethers } = await network.connect();

const MODULE_ID = "MyTransparentProxyModule";
const PROXY_FUTURE_ID = `${MODULE_ID}#MyTransparentUpgradeableProxy`;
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

async function getIgnitionProxyAddress(): Promise<string> {
  const { chainId } = await ethers.provider.getNetwork();
  const deploymentFile = path.join(
    process.cwd(),
    "ignition",
    "deployments",
    `chain-${chainId.toString()}`,
    "deployed_addresses.json",
  );

  const deployedAddresses = JSON.parse(
    await readFile(deploymentFile, "utf8"),
  ) as Record<string, string>;

  const proxyAddress = deployedAddresses[PROXY_FUTURE_ID];
  if (proxyAddress === undefined) {
    throw new Error(`Proxy address not found for future: ${PROXY_FUTURE_ID}`);
  }

  return proxyAddress;
}

async function main() {
  const [owner] = await ethers.getSigners();
  const proxyAddress = await getIgnitionProxyAddress();

  const currentImplementation = await readAddressFromSlot(
    proxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const proxyAdminAddress = await readAddressFromSlot(
    proxyAddress,
    ERC1967_ADMIN_SLOT,
  );

  console.log("proxyAddress:", proxyAddress);
  console.log("currentImplementation:", currentImplementation);
  console.log("proxyAdminAddress:", proxyAdminAddress);

  const MyContractV2 = await ethers.getContractFactory("MyContractV2");
  const logicV2 = await MyContractV2.deploy();
  await logicV2.waitForDeployment();
  const logicV2Address = await logicV2.getAddress();
  console.log("logicV2Address:", logicV2Address);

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

  const upgradedImplementation = await readAddressFromSlot(
    proxyAddress,
    ERC1967_IMPLEMENTATION_SLOT,
  );
  const myContractV2Proxy = MyContractV2.attach(proxyAddress);

  console.log("upgradedImplementation:", upgradedImplementation);
  console.log("value:", (await myContractV2Proxy.value()).toString());
  console.log("version:", (await myContractV2Proxy.version()).toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
