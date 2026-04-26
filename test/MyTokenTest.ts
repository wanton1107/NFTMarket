/*
 * @Author: wangtong(39364)
 * @Date: 2026-04-20 16:30:39
 * @FilePath: /NFTMarket/test/MyTokenTest.ts
 * @Description:
 */
import { expect } from "chai";
import { network } from "hardhat";
import type { MyToken } from "../types/ethers-contracts/contracts/mocks/MyToken.js";

const { ethers } = await network.connect();

describe("MyTokenTest", function () {
  let myToken: MyToken;
  const REAL_SUPPLY = 100_000_000_000_000n;
  beforeEach(async function () {
    const MyToken = await ethers.getContractFactory("MyToken");
    myToken = await MyToken.deploy("MyToken", "MTK", 18, REAL_SUPPLY);
    await myToken.waitForDeployment();
  });

  it("Test Deploy", async function () {
    const [owner] = await ethers.getSigners();
    const initialBalance = await myToken.balanceOf(owner.address);
    expect(initialBalance).to.equal(REAL_SUPPLY);
  });

  it("Test Owner Mint", async function () {
    const [owner, user] = await ethers.getSigners();

    await expect(
      myToken.connect(user).mint(user.address, 100n),
    ).to.be.revertedWithCustomError(myToken, "OwnableUnauthorizedAccount");

    await myToken.connect(owner).mint(user.address, 100n);
    const finalBalance = await myToken.balanceOf(user.address);
    expect(finalBalance).to.equal(100n);
  });

  it("Test Transfer", async function () {
    const [owner, user1, user2] = await ethers.getSigners();

    // 默认代币为0
    expect(await myToken.balanceOf(user1.address)).to.equal(0n);
    await myToken.connect(owner).mint(user1.address, 10n);
    expect(await myToken.balanceOf(user1.address)).to.equal(10n);
    await myToken.connect(owner).transfer(user2.address, 10n);
    expect(await myToken.balanceOf(user2.address)).to.equal(10n);
  });
});
