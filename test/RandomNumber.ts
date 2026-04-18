import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.connect();

describe("RandomNumber", function () {
  const KEY_HASH = `0x${"11".repeat(32)}`;
  const FUND_AMOUNT = ethers.parseEther("300");
  const BASE_FEE = ethers.parseEther("0.25");
  const GAS_PRICE_LINK = ethers.parseUnits("1", "gwei");
  const WEI_PER_UNIT_LINK = ethers.parseEther("0.004");
  const logStep = (message: string) =>
    console.log(`[RandomNumber Test] ${message}`);

  async function requestAndFulfillRandomWords(
    vrfCoordinator: Awaited<ReturnType<typeof deployFixture>>["vrfCoordinator"],
    consumer: Awaited<ReturnType<typeof deployFixture>>["consumer"],
    label: string,
  ) {
    logStep(`${label}: 开始发起随机数请求`);
    const requestTx = await consumer.requestRandomWords();
    await requestTx.wait();

    const requestId = await consumer.s_requestId();
    logStep(`${label}: 随机数请求已提交, requestId=${requestId.toString()}`);
    expect(requestId).to.be.greaterThan(0n);

    logStep(`${label}: 开始执行 mock fulfill 回调`);
    await expect(
      vrfCoordinator.fulfillRandomWords(requestId, await consumer.getAddress()),
    ).to.emit(consumer, "ReturnedRandomness");

    const firstWord = await consumer.s_randomWords(0);
    const secondWord = await consumer.s_randomWords(1);
    logStep(
      `${label}: 随机数回调完成, randomWords=[${firstWord.toString()}, ${secondWord.toString()}]`,
    );

    return {
      requestId,
      firstWord,
      secondWord,
    };
  }

  async function deployFixture() {
    const [owner, otherAccount] = await ethers.getSigners();

    const vrfCoordinator = await ethers.deployContract(
      "ChainlinkVRFCoordinatorV2_5Mock",
      [BASE_FEE, GAS_PRICE_LINK, WEI_PER_UNIT_LINK],
    );
    await vrfCoordinator.waitForDeployment();
    logStep(`VRF Coordinator 已部署: ${await vrfCoordinator.getAddress()}`);

    const createSubTx = await vrfCoordinator.createSubscription();
    const createSubReceipt = await createSubTx.wait();
    const subscriptionCreatedLog = createSubReceipt!.logs
      .map((log) => {
        try {
          return vrfCoordinator.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((log) => log?.name === "SubscriptionCreated");

    if (!subscriptionCreatedLog) {
      throw new Error("SubscriptionCreated event not found");
    }
    const subscriptionId = subscriptionCreatedLog.args.subId;
    const [, , , subOwner] = await vrfCoordinator.getSubscription(
      subscriptionId,
    );

    expect(subOwner).to.equal(await owner.getAddress());
    logStep(`订阅已创建: subscriptionId=${subscriptionId.toString()}`);

    await vrfCoordinator.fundSubscription(subscriptionId, FUND_AMOUNT);
    logStep(`订阅已充值: amount=${ethers.formatEther(FUND_AMOUNT)} LINK`);

    const consumer = await ethers.deployContract("RandomNumber", [
      subscriptionId,
      await vrfCoordinator.getAddress(),
      KEY_HASH,
    ]);
    await consumer.waitForDeployment();
    logStep(`Consumer 已部署: ${await consumer.getAddress()}`);

    await vrfCoordinator.addConsumer(
      subscriptionId,
      await consumer.getAddress(),
    );
    logStep(`Consumer 已加入订阅: ${await consumer.getAddress()}`);

    return {
      owner,
      otherAccount,
      vrfCoordinator,
      consumer,
      subscriptionId,
    };
  }

  it("在本地 mock 上可以完成 VRF v2.5 请求和回调", async function () {
    const { vrfCoordinator, consumer } = await deployFixture();
    const { firstWord, secondWord } = await requestAndFulfillRandomWords(
      vrfCoordinator,
      consumer,
      "第 1 次请求",
    );

    expect(firstWord).to.not.equal(0n);
    expect(secondWord).to.not.equal(0n);
    expect(secondWord).to.not.equal(firstWord);
  });

  it("同一个 coordinator 上连续两次请求会得到不同随机数", async function () {
    const { vrfCoordinator, consumer } = await deployFixture();

    const firstResult = await requestAndFulfillRandomWords(
      vrfCoordinator,
      consumer,
      "第一次连续请求",
    );
    const secondResult = await requestAndFulfillRandomWords(
      vrfCoordinator,
      consumer,
      "第二次连续请求",
    );

    expect(secondResult.requestId).to.be.greaterThan(firstResult.requestId);
    expect(secondResult.firstWord).to.not.equal(firstResult.firstWord);
    expect(secondResult.secondWord).to.not.equal(firstResult.secondWord);
  });

  it("只允许合约 owner 发起随机数请求", async function () {
    const { consumer, otherAccount } = await deployFixture();
    logStep(
      `验证 onlyOwner 限制: non-owner=${await otherAccount.getAddress()}`,
    );

    await expect(
      consumer.connect(otherAccount).requestRandomWords(),
    ).to.be.revertedWith("Only callable by owner");
  });
});
