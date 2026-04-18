// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {
    Initializable
} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract MyContractV2 is Initializable {
    uint256 public value;
    uint256 public version;
    bool private _migrated;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    function initialize(uint256 _value) public initializer {
        value = _value;
    }

    function setValue(uint256 _value) public {
        value = _value;
    }

    function setVersion(uint256 _version) public {
        version = _version;
    }

    function migrate(uint256 _version) public {
        require(!_migrated, "Already migrated");
        require(_version > version, "Invalid version");
        version = _version;
        value = 0;
        _migrated = true;
    }

    // 预留存储空间
    uint256[48] private __gap;
}
