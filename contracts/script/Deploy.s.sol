// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ProofPayEscrow} from "../src/ProofPayEscrow.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {IPrimusZKTLS} from "../src/interfaces/IPrimusZKTLS.sol";

/// Multi-chain deploy script supporting BOTH Base Mainnet (8453) and Base Sepolia (84532).
/// Defaults to Circle's official canonical USDC on both chains; forbids MockUSDC on Mainnet.
contract Deploy is Script {
    address constant BASE_MAINNET_USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address constant BASE_SEPOLIA_USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;

    function run() external {
        require(block.chainid == 8453 || block.chainid == 84532, "Supported: Base Mainnet (8453) or Base Sepolia (84532)");
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);
        address verifier = vm.envAddress("PRIMUS_VERIFIER");
        address arbiter = vm.envOr("ARBITER", deployer);
        bool useMock = vm.envOr("USE_MOCK_USDC", false);
        require(!(block.chainid == 8453 && useMock), "MockUSDC is forbidden on Base Mainnet");

        address defaultUsdc = block.chainid == 8453 ? BASE_MAINNET_USDC : BASE_SEPOLIA_USDC;
        address usdc = vm.envOr("USDC", defaultUsdc);

        vm.startBroadcast(pk);
        if (block.chainid == 84532 && useMock) {
            usdc = address(new MockUSDC());
        }
        ProofPayEscrow escrow = new ProofPayEscrow(IERC20(usdc), IPrimusZKTLS(verifier), arbiter, deployer);
        vm.stopBroadcast();

        console.log("Chain ID :", block.chainid);
        console.log("USDC     :", usdc);
        console.log("Escrow   :", address(escrow));
        console.log("Verifier :", verifier);
    }
}
