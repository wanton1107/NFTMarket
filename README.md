<!--
 * @Author: wangtong(39364)
 * @Date: 2026-04-16 09:01:44
 * @FilePath: /NFTMarket/README.md
 * @Description:
-->

## Hardhat NFT 拍卖行作业

使用 Hardhat 开发框架开发 NFT 拍卖行

### 项目简介

#### 本地

1. 本地实现基于 ERC20 代币、实现基于 ERC721 的 NFT、实现模拟预言机
2. 实现 NFT 竞拍市场
3. 用户上架时可指定支付代币合约地址，支持 ETH 和指定合约代币报价
4. 通过模拟预言机获取当前报价美元额度

#### sepolia

1. 实现 NFT 竞拍市场
2. 用户上架时可指定支付代币合约地址，支持 ETH 和指定合约代币报价，测试时使用 LINK 和 ETH 支付
3. 通过 sepolia chainlink 预言机获取当前报价美元额度

### 项目结构

- contract
  - MockOracle.sol：本地测试时使用的预言机
  - MyToken.sol：本地测试时使用的代币
  - transparent：透明代理合约相关
    - NFTAuction.sol：基于透明合约代理实现的 NFT 拍卖市场合约 V1
    - NFTAuctionV2.sol：基于透明合约代理实现的 NFT 拍卖市场合约 V2
  - UUPS：UUPS 相关
    - UUPSNFTAuctionV1.sol：基于 UUPS 实现的 NFT 拍卖市场合约 V1
    - UUPSNFTAuctionV2.sol：基于 UUPS 实现的 NFT 拍卖市场合约 V2
- ignition
  - modules
    - sepolia：sepolia 测试网部署相关脚本
      - MockContract.ts：测试网使用 NFT 部署脚本
      - TransparentNFTAuction.ts：测试网使用透明代理实现 NFT 部署脚本
    - MockContract.ts：本地测试时相关 Mock 合约部署脚本，包括代币、NFT、预言机
    - TransparentNFTAuction.ts：本地使用透明代理实现 NFT 部署脚本
    - UUPSNFTAuction.ts：本地使用 UUPS 实现 NFT 部署脚本
- scripts
  - sepolia：sepolia 测试网交互脚本
    - auction.ts：sepolia 测试网拍卖流程脚本
  - auction.ts：本地测试拍卖流程脚本
  - inspect-proxy：链上 AdminProxy 部署地址查询脚本
- test
  - NFTAuction.ts：NFT 市场合约测试脚本

### sepolia 测试网执行记录

https://sepolia.etherscan.io/address/0xa95B8411ce35D26Bf510C377B11780AF589dbe56
