// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {
    AggregatorV3Interface
} from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";

contract NFTAuction is Initializable, ReentrancyGuard, ERC721Holder {
    struct Auction {
        address nft;
        uint256 nftId;
        address payable seller;
        uint256 startTime;
        uint256 duration;
        uint256 startingPriceInDollars;
        uint256 highestBid;
        uint256 highestBidInDollars;
        address highestBidder;
        address highestBidToken;
        IERC20 paymentToken;
    }

    event StartBid(uint256 indexed auctionId);
    event Bid(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount,
        bool isETHBid
    );
    event EndBid(uint256 indexed auctionId, address indexed bidder);
    event OwnershipTransferred(
        address indexed previousOwner,
        address indexed newOwner
    );

    address private _owner;
    mapping(uint256 => Auction) public auctions;
    uint256 public auctionId;
    mapping(address => address) public tokenToOracle;
    mapping(address => mapping(uint256 => bool)) public nftToAuction;

    modifier onlyOwner() {
        require(msg.sender == _owner, "Only owner can call this function");
        _;
    }

    constructor() {
        _disableInitializers();
    }

    function initialize(address initialOwner) public initializer {
        require(
            initialOwner != address(0),
            "Initial owner cannot be the zero address"
        );
        // __ReentrancyGuard_init();
        _owner = initialOwner;
    }

    function setOracle(address token, address oracle) external onlyOwner {
        require(oracle != address(0), "Oracle cannot be the zero address");
        tokenToOracle[token] = oracle;
    }

    function isEnded(uint256 auctionId_) public view returns (bool) {
        Auction storage auction = auctions[auctionId_];
        return
            auction.startTime > 0 &&
            block.timestamp >= auction.startTime + auction.duration;
    }

    function startBid(
        address nft,
        uint256 nftId,
        uint256 startingPriceInDollars,
        uint256 duration,
        address paymentToken
    ) external {
        require(nft != address(0), "NFT cannot be the zero address");
        require(startingPriceInDollars > 0, "Starting price cannot be zero");
        require(duration > 0, "Duration cannot be zero");
        require(!nftToAuction[nft][nftId], "NFT already in auction");
        require(
            paymentToken != address(0),
            "Payment token cannot be the zero address"
        );
        auctions[auctionId] = Auction(
            nft,
            nftId,
            payable(msg.sender),
            block.timestamp,
            duration,
            startingPriceInDollars * 10 ** 8,
            0,
            0,
            address(0),
            address(0),
            IERC20(paymentToken)
        );
        IERC721(nft).safeTransferFrom(msg.sender, address(this), nftId);
        nftToAuction[nft][nftId] = true;
        emit StartBid(auctionId);
        auctionId++;
    }

    function bid(
        uint256 auctionId_,
        uint256 amount
    ) external payable nonReentrant {
        Auction storage auction = auctions[auctionId_];
        require(auction.startTime > 0, "Auction not started");
        require(
            block.timestamp < auction.startTime + auction.duration,
            "Auction ended"
        );
        require(
            msg.sender != auction.highestBidder,
            "You are already the highest bidder"
        );
        uint256 bidPriceInDollars;
        // 是否直接使用ETH出价
        bool isETHBid = msg.value > 0;
        if (isETHBid) {
            require(
                msg.value == amount,
                "ETH bid amount must be equal to the amount"
            );
            // 使用address(0)作为ETH的token地址
            uint256 price = getPriceInDollars(address(0));
            bidPriceInDollars = _toUsd(amount, 18, price);
        } else {
            require(amount > 0, "Amount must be greater than 0");
            // 使用其他代币支付，需先转换为paymentToken
            uint256 price = getPriceInDollars(address(auction.paymentToken));
            uint8 decimals = IERC20Metadata(address(auction.paymentToken))
                .decimals();
            bidPriceInDollars = _toUsd(amount, decimals, price);
            bool success = auction.paymentToken.transferFrom(
                msg.sender,
                address(this),
                amount
            );
            require(success, "Transfer failed");
        }
        require(
            bidPriceInDollars > auction.startingPriceInDollars,
            "Bid price must be higher than the starting price"
        );
        require(
            bidPriceInDollars > auction.highestBidInDollars,
            "Bid price must be higher than the current highest bid"
        );
        // 已存在最高出价者
        if (auction.highestBidder != address(0)) {
            // 退还最高出价者的资金
            if (auction.highestBidToken == address(0)) {
                (bool success, ) = payable(auction.highestBidder).call{
                    value: auction.highestBid
                }("");
                require(success, "Transfer failed");
            } else {
                bool success = auction.paymentToken.transfer(
                    auction.highestBidder,
                    auction.highestBid
                );
                require(success, "Transfer failed");
            }
        }
        auction.highestBid = amount;
        auction.highestBidder = msg.sender;
        auction.highestBidToken = isETHBid
            ? address(0)
            : address(auction.paymentToken);
        auction.highestBidInDollars = bidPriceInDollars;
        emit Bid(auctionId_, msg.sender, amount, isETHBid);
    }

    function endBid(uint256 auctionId_) external nonReentrant {
        Auction storage auction = auctions[auctionId_];
        require(isEnded(auctionId_), "Auction not ended");
        if (auction.highestBidder != address(0)) {
            IERC721(auction.nft).safeTransferFrom(
                address(this),
                auction.highestBidder,
                auction.nftId
            );

            if (auction.highestBidToken == address(0)) {
                (bool success, ) = payable(auction.seller).call{
                    value: auction.highestBid
                }("");
                require(success, "Transfer failed");
            } else {
                bool success = auction.paymentToken.transfer(
                    auction.seller,
                    auction.highestBid
                );
                require(success, "Transfer failed");
            }

            emit EndBid(auctionId_, auction.highestBidder);
        } else {
            emit EndBid(auctionId_, address(0));
        }
        nftToAuction[auction.nft][auction.nftId] = false;
    }

    function getPriceInDollars(address token) public view returns (uint256) {
        address oracle = tokenToOracle[token];
        require(oracle != address(0), "Oracle not set");
        AggregatorV3Interface dataFeed = AggregatorV3Interface(oracle);
        (, int256 price, , , ) = dataFeed.latestRoundData();
        return uint256(price);
    }

    function _toUsd(
        uint256 amount,
        uint256 amountDecimals,
        uint256 price
    ) internal pure returns (uint256) {
        uint256 scale = 10 ** amountDecimals;
        uint256 usdAmount = (amount * price) / scale;
        return usdAmount;
    }

    function getVersion() public pure virtual returns (uint256) {
        return 1;
    }

    function getVersionDescription()
        public
        pure
        virtual
        returns (string memory)
    {
        return "NFTAuction v1.0.0";
    }
}
