// contracts/UUPSVaultV2.sol
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract UUPSContractV2 is Initializable, UUPSUpgradeable, OwnableUpgradeable {
    uint256 public value;
    uint256 public version;

    // 新增功能
    mapping(address => uint256) public balances;

    constructor() {
        _disableInitializers();
    }

    function initialize(uint256 _initialValue) public initializer {
        __Ownable_init(msg.sender);
        value = _initialValue;
        version = 2;
    }

    function setValue(uint256 _value) external onlyOwner {
        value = _value;
    }

    // 新增功能
    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw(uint256 amount) external {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
    }

    function _authorizeUpgrade(
        address newImplementation
    ) internal override onlyOwner {}

    uint256[47] __gap; // 调整槽位
}
