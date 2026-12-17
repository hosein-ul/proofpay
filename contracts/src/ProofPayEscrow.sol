// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Ownable2Step, Ownable} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {IPrimusZKTLS, Attestation} from "./interfaces/IPrimusZKTLS.sol";

/// @title ProofPayEscrow (Hardened Multi-Chain Release — Base Mainnet & Base Sepolia)
/// @notice Locks canonical Circle USDC against a Primus zkTLS condition and releases funds atomically on proof verification.
contract ProofPayEscrow is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum State { None, Draft, Funded, Settled, Refunded, Disputed, Resolved }

    struct Task {
        address payer;
        address beneficiary;
        uint128 amount;
        uint64 deadline;
        uint64 fundedAt;
        uint64 disputedAt;
        State state;
        IPrimusZKTLS taskVerifier; // Snapshotted at creation so owner setVerifier() cannot affect active escrows
        bytes32 urlHash;
        bytes32 conditionsHash;
        bytes32 additionParamsHash;
        bytes32 dataHash;
    }

    IERC20 public immutable token;
    IPrimusZKTLS public verifier;
    address public arbiter;
    uint64 public constant MAX_SKEW = 5 minutes;
    uint64 public constant ARBITER_TIMEOUT = 30 days;

    uint128 public maxTaskAmount;
    uint256 public maxTotalEscrow;
    uint256 public activeEscrowTotal;

    mapping(bytes32 => Task) public tasks;
    mapping(bytes32 => bool) public consumed;
    mapping(address => uint256) public claimable;

    event TaskCreated(bytes32 indexed id, address indexed payer, address indexed beneficiary, uint256 amount, uint64 deadline, address verifier);
    event TaskFunded(bytes32 indexed id, uint256 amount);
    event TaskSettled(bytes32 indexed id, address indexed beneficiary, uint256 amount, bytes32 attestationDigest);
    event TaskRefunded(bytes32 indexed id, address indexed payer, uint256 amount);
    event TaskDisputed(bytes32 indexed id, address indexed by);
    event TaskResolved(bytes32 indexed id, bool released);
    event TaskSplit(bytes32 indexed id, uint256 toBeneficiary, uint256 toPayer);
    event Claimed(address indexed account, uint256 amount);
    event VerifierChanged(address indexed verifier);
    event ArbiterChanged(address indexed arbiter);
    event ExposureCapsUpdated(uint128 maxTaskAmount, uint256 maxTotalEscrow);

    error BadState(State have);
    error NotPayer();
    error NotArbiter();
    error NotParty();
    error ZeroValue();
    error BadDeadline();
    error TaskExists();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error WrongBeneficiary();
    error NotBound(string field);
    error Replayed();
    error ZeroAddress();
    error ArbiterStillHasTime();
    error OutsideWindow();
    error NothingToClaim();
    error ExposureCapExceeded(string kind);

    constructor(IERC20 token_, IPrimusZKTLS verifier_, address arbiter_, address owner_) Ownable(owner_) {
        if (address(token_) == address(0) || address(verifier_) == address(0) || arbiter_ == address(0)) revert ZeroAddress();
        token = token_;
        verifier = verifier_;
        arbiter = arbiter_;
    }

    function setVerifier(IPrimusZKTLS v) external onlyOwner {
        if (address(v) == address(0)) revert ZeroAddress();
        verifier = v;
        emit VerifierChanged(address(v));
    }

    function setArbiter(address a) external onlyOwner {
        if (a == address(0)) revert ZeroAddress();
        arbiter = a;
        emit ArbiterChanged(a);
    }

    function setExposureCaps(uint128 maxTaskAmount_, uint256 maxTotalEscrow_) external onlyOwner {
        maxTaskAmount = maxTaskAmount_;
        maxTotalEscrow = maxTotalEscrow_;
        emit ExposureCapsUpdated(maxTaskAmount_, maxTotalEscrow_);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function createTask(
        bytes32 id,
        address beneficiary,
        uint128 amount,
        uint64 deadline,
        bytes32 urlHash,
        bytes32 conditionsHash,
        bytes32 additionParamsHash,
        bytes32 dataHash
    ) external whenNotPaused {
        if (tasks[id].state != State.None) revert TaskExists();
        if (amount == 0 || beneficiary == address(0)) revert ZeroValue();
        if (deadline <= block.timestamp) revert BadDeadline();
        if (maxTaskAmount > 0 && amount > maxTaskAmount) revert ExposureCapExceeded("task");
        tasks[id] = Task(
            msg.sender,
            beneficiary,
            amount,
            deadline,
            0,
            0,
            State.Draft,
            verifier,
            urlHash,
            conditionsHash,
            additionParamsHash,
            dataHash
        );
        emit TaskCreated(id, msg.sender, beneficiary, amount, deadline, address(verifier));
    }

    function fund(bytes32 id) external nonReentrant whenNotPaused {
        Task storage t = tasks[id];
        if (t.state != State.Draft) revert BadState(t.state);
        if (msg.sender != t.payer) revert NotPayer();
        if (t.deadline <= block.timestamp) revert DeadlinePassed();
        if (maxTaskAmount > 0 && t.amount > maxTaskAmount) revert ExposureCapExceeded("task");
        if (maxTotalEscrow > 0 && activeEscrowTotal + t.amount > maxTotalEscrow) revert ExposureCapExceeded("total");
        t.state = State.Funded;
        t.fundedAt = uint64(block.timestamp);
        activeEscrowTotal += t.amount;
        token.safeTransferFrom(msg.sender, address(this), t.amount);
        emit TaskFunded(id, t.amount);
    }

    function settle(bytes32 id, Attestation calldata att) external nonReentrant whenNotPaused {
        Task storage t = tasks[id];
        if (t.state != State.Funded && t.state != State.Disputed) revert BadState(t.state);
        if (block.timestamp > t.deadline) revert DeadlinePassed();

        if (att.recipient != t.beneficiary) revert WrongBeneficiary();
        if (keccak256(bytes(att.request.url)) != t.urlHash) revert NotBound("url");
        if (keccak256(bytes(att.attConditions)) != t.conditionsHash) revert NotBound("conditions");
        if (keccak256(bytes(att.additionParams)) != t.additionParamsHash) revert NotBound("additionParams");
        if (keccak256(bytes(att.data)) != t.dataHash) revert NotBound("data");
        uint64 ts = att.timestamp > 1e12 ? att.timestamp / 1000 : att.timestamp;
        if (ts < t.fundedAt || ts > block.timestamp + MAX_SKEW) revert OutsideWindow();

        bytes32 digest = _contentDigest(att);
        if (consumed[digest]) revert Replayed();
        consumed[digest] = true;

        t.taskVerifier.verifyAttestation(att);

        t.state = State.Settled;
        activeEscrowTotal -= t.amount;
        token.safeTransfer(t.beneficiary, t.amount);
        emit TaskSettled(id, t.beneficiary, t.amount, digest);
    }

    function _contentDigest(Attestation calldata a) private pure returns (bytes32) {
        return keccak256(
            abi.encode(
                a.recipient,
                keccak256(bytes(a.request.url)),
                keccak256(bytes(a.request.header)),
                keccak256(bytes(a.request.method)),
                keccak256(bytes(a.request.body)),
                keccak256(bytes(a.data)),
                keccak256(bytes(a.attConditions)),
                a.timestamp,
                keccak256(bytes(a.additionParams))
            )
        );
    }

    function refund(bytes32 id) external nonReentrant {
        Task storage t = tasks[id];
        if (t.state != State.Funded) revert BadState(t.state);
        if (msg.sender != t.payer) revert NotPayer();
        if (block.timestamp <= t.deadline) revert DeadlineNotPassed();
        t.state = State.Refunded;
        activeEscrowTotal -= t.amount;
        token.safeTransfer(t.payer, t.amount);
        emit TaskRefunded(id, t.payer, t.amount);
    }

    function dispute(bytes32 id) external whenNotPaused {
        Task storage t = tasks[id];
        if (t.state != State.Funded) revert BadState(t.state);
        if (msg.sender != t.payer && msg.sender != t.beneficiary) revert NotParty();
        t.state = State.Disputed;
        t.disputedAt = uint64(block.timestamp);
        emit TaskDisputed(id, msg.sender);
    }

    function resolve(bytes32 id, bool release) external nonReentrant {
        if (msg.sender != arbiter) revert NotArbiter();
        Task storage t = tasks[id];
        if (t.state != State.Disputed) revert BadState(t.state);
        t.state = State.Resolved;
        activeEscrowTotal -= t.amount;
        token.safeTransfer(release ? t.beneficiary : t.payer, t.amount);
        emit TaskResolved(id, release);
    }

    function splitStale(bytes32 id) external nonReentrant {
        Task storage t = tasks[id];
        if (t.state != State.Disputed) revert BadState(t.state);
        if (block.timestamp < t.disputedAt + ARBITER_TIMEOUT) revert ArbiterStillHasTime();
        t.state = State.Resolved;
        activeEscrowTotal -= t.amount;
        uint256 half = uint256(t.amount) / 2;
        uint256 rest = uint256(t.amount) - half;
        if (half > 0) claimable[t.beneficiary] += half;
        claimable[t.payer] += rest;
        emit TaskSplit(id, half, rest);
    }

    function claim() external nonReentrant {
        uint256 amt = claimable[msg.sender];
        if (amt == 0) revert NothingToClaim();
        claimable[msg.sender] = 0;
        token.safeTransfer(msg.sender, amt);
        emit Claimed(msg.sender, amt);
    }
}
