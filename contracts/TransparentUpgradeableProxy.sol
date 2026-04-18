// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {
    TransparentUpgradeableProxy as BaseTransparentUpgradeableProxy
} from "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol";

contract TransparentUpgradeableProxy is BaseTransparentUpgradeableProxy {
    constructor(
        address _logic,
        address _admin,
        bytes memory _data
    ) BaseTransparentUpgradeableProxy(_logic, _admin, _data) {}
}
