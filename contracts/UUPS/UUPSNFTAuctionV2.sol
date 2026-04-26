// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./UUPSNFTAuctionV1.sol";
contract UUPSNFTAuctionV2 is UUPSNFTAuctionV1 {
    function getVersion() public pure override returns (uint256) {
        return 2;
    }

    function getVersionDescription()
        public
        pure
        override
        returns (string memory)
    {
        return "NFTAuction v2.0.0";
    }
}
