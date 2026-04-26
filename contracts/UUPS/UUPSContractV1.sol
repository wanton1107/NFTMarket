// contracts/UUPSVaultV1.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract UUPSContractV1 is Initializable, UUPSUpgradeable, OwnableUpgradeable {
    uint256 public value;
    uint256 public version;

    // 禁用构造函数，强制使用初始化函数
    constructor() {
        _disableInitializers();
    }

    function initialize(uint256 _initialValue) public initializer {
        __Ownable_init(msg.sender);
        value = _initialValue;
        version = 1;
    }

    function setValue(uint256 _value) external onlyOwner {
        value = _value;
    }

    // UUPS 要求：授权升级
    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyOwner {}

    // 预留存储槽位
    uint256[48] __gap;
}
