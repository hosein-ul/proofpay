// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ProofPayEscrow} from "../src/ProofPayEscrow.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {IPrimusZKTLS} from "../src/interfaces/IPrimusZKTLS.sol";

contract Deploy is Script {
    address constant BASE_MAINNET_USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address constant BASE_SEPOLIA_USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;

    function run() external {
        require(block.chainid == 8453 || block.chainid == 84532, "Supported: Base Mainnet (8453) or Base Sepolia (84532)");
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);
        address verifier = vm.envAddress("PRIMUS_VERIFIER");

        bool isMainnet = block.chainid == 8453;
        bool useMock = vm.envOr("USE_MOCK_USDC", false);
        require(!(isMainnet && useMock), "MockUSDC is forbidden on Base Mainnet");

        address multisigOwner = vm.envOr("MULTISIG_OWNER", address(0));
        bool allowEoaOwner = vm.envOr("ALLOW_EOA_OWNER", false);
        if (isMainnet && multisigOwner == address(0)) {
            require(allowEoaOwner, "Base Mainnet requires MULTISIG_OWNER (or explicit ALLOW_EOA_OWNER=true)");
        }
        address targetOwner = multisigOwner != address(0) ? multisigOwner : deployer;

        address arbiter = vm.envOr("ARBITER", targetOwner);
        require(arbiter != address(0), "ARBITER cannot be zero");

        uint256 maxTaskWhole = vm.envOr("MAX_TASK_AMOUNT_USDC", uint256(0));
        uint256 maxTotalWhole = vm.envOr("MAX_TOTAL_ESCROW_USDC", uint256(0));
        uint128 maxTaskAtomic = uint128(maxTaskWhole * 1e6);
        uint256 maxTotalAtomic = maxTotalWhole * 1e6;
        bool needsCapInit = maxTaskAtomic > 0 || maxTotalAtomic > 0;

        address defaultUsdc = isMainnet ? BASE_MAINNET_USDC : BASE_SEPOLIA_USDC;
        address usdc = vm.envOr("USDC", defaultUsdc);

        vm.startBroadcast(pk);
        if (!isMainnet && useMock) {
            usdc = address(new MockUSDC());
        }

        address initialOwner = needsCapInit ? deployer : targetOwner;
        ProofPayEscrow escrow = new ProofPayEscrow(IERC20(usdc), IPrimusZKTLS(verifier), arbiter, initialOwner);

        if (needsCapInit) {
            escrow.setExposureCaps(maxTaskAtomic, maxTotalAtomic);
            if (targetOwner != deployer) {
                escrow.transferOwnership(targetOwner);
            }
        }
        vm.stopBroadcast();

        console.log("Chain ID       :", block.chainid);
        console.log("USDC           :", usdc);
        console.log("Escrow         :", address(escrow));
        console.log("Verifier       :", verifier);
        console.log("Arbiter        :", arbiter);
        console.log("Initial Owner  :", initialOwner);
        console.log("Target Owner   :", targetOwner);
        console.log("Max Task USDC  :", maxTaskWhole);
        console.log("Max Total USDC :", maxTotalWhole);
        if (needsCapInit && targetOwner != deployer) {
            console.log("NEXT STEP: Execute acceptOwnership() from MULTISIG_OWNER to complete 2-step ownership transfer.");
        }
    }
}
