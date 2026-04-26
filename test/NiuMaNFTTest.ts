/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-20 17:00:58
 * @FilePath: /NFTMarket/test/NiuMaNFTTest.ts
 * @Description:
 */
import { expect } from "chai";
import { network } from "hardhat";
import type { NiuMaNFT } from "../types/ethers-contracts/contracts/NiuMaNFT.js";

const { ethers } = await network.connect();

describe("NiuMaNFTTest", function () {
  let niuMaNFT: NiuMaNFT;
  beforeEach(async function () {
    const NiuMaNFT = await ethers.getContractFactory("NiuMaNFT");
    const [owner] = await ethers.getSigners();
    niuMaNFT = await NiuMaNFT.deploy(owner.address);
    await niuMaNFT.waitForDeployment();
  });

  it("Test Deploy", async function () {
    const [owner] = await ethers.getSigners();
    const ownerBalance = await niuMaNFT.balanceOf(owner.address);
    expect(ownerBalance).to.equal(0n);
  });

  it("Test Owner Mint", async function () {
    const [owner, user] = await ethers.getSigners();

    await expect(
      niuMaNFT
        .connect(user)
        .safeMint(
          user.address,
          "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
        ),
    ).to.be.revertedWithCustomError(niuMaNFT, "OwnableUnauthorizedAccount");

    await niuMaNFT
      .connect(owner)
      .safeMint(
        user.address,
        "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
      );
    const userBalance = await niuMaNFT.balanceOf(user.address);
    expect(userBalance).to.equal(1n);
    const tokenURI = await niuMaNFT.tokenURI(0);
    expect(tokenURI).to.equal(
      "ipfs://bafkreigudsd7lzuq66bnjwr2z2mmitzzjw5x3sz6nn4nnhzvexcecvmhhi",
    );
  });
});
