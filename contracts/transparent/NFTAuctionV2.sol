// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./NFTAuction.sol";
contract NFTAuctionV2 is NFTAuction {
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
