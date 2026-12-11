// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { euint256, ConfidentialOps } from "./interfaces/ConfidentialTypes.sol";
import { MockTokenizedEquity } from "./MockTokenizedEquity.sol";
import { NoteWithdrawVerifier } from "./verifiers/NoteWithdrawVerifier.sol";

/// @title OpaqueVault
/// @notice Shielded note pool & encrypted euint256 balance vault for Opaque on Base Sepolia.
contract OpaqueVault {
    using ConfidentialOps for euint256;

    NoteWithdrawVerifier public immutable withdrawVerifier;
    address public exchange;
    address public immutable owner;

    /// @notice assetId => ERC20 token (0 = USDC, 1 = tNVDA, 2 = tAAPL, 3 = tTSLA, 4 = tSPY)
    mapping(uint8 => address) public assets;

    /// @notice Encrypted trader balances (zero plaintext position exposure onchain)
    mapping(address => mapping(uint8 => euint256)) private _encryptedBalances;

    /// @notice Poseidon note commitments & valid Merkle roots
    bytes32[] public noteCommitments;
    mapping(uint256 => bool) public knownRoots;
    uint256 public currentRoot;

    /// @notice Spent nullifiers preventing double-spends on private withdrawals
    mapping(uint256 => bool) public nullifierSpent;

    event AssetRegistered(uint8 indexed assetId, address indexed token);
    event ShieldedDeposit(
        uint8 indexed assetId,
        bytes32 indexed commitment,
        uint256 leafIndex,
        uint256 newRoot
    );
    event ShieldedWithdraw(
        uint8 indexed assetId,
        uint256 indexed nullifierHash,
        address indexed recipient,
        uint256 amount
    );
    event EncryptedBalanceUpdated(address indexed trader, uint8 indexed assetId, euint256 handle);

    modifier onlyOwner() {
        require(msg.sender == owner, "ONLY_OWNER");
        _;
    }

    modifier onlyExchange() {
        require(msg.sender == exchange, "ONLY_EXCHANGE");
        _;
    }

    constructor(address _withdrawVerifier) {
        withdrawVerifier = NoteWithdrawVerifier(_withdrawVerifier);
        owner = msg.sender;
    }

    function setExchange(address _exchange) external onlyOwner {
        exchange = _exchange;
    }

    function registerAsset(uint8 assetId, address token) external onlyOwner {
        require(token != address(0), "ZERO_TOKEN");
        assets[assetId] = token;
        emit AssetRegistered(assetId, token);
    }

    /// @notice Deposit public ERC-20 tokens into a shielded Poseidon note & encrypted balance.
    function deposit(
        uint8 assetId,
        uint256 amount,
        bytes32 commitment,
        uint256 newRoot
    ) external {
        address token = assets[assetId];
        require(token != address(0), "UNKNOWN_ASSET");
        require(amount > 0, "ZERO_AMOUNT");

        require(MockTokenizedEquity(token).transferFrom(msg.sender, address(this), amount), "TRANSFER_FAILED");

        uint256 leafIndex = noteCommitments.length;
        noteCommitments.push(commitment);
        currentRoot = newRoot;
        knownRoots[newRoot] = true;

        euint256 delta = ConfidentialOps.asEuint256(amount);
        euint256 updated = _encryptedBalances[msg.sender][assetId].add(delta);
        _encryptedBalances[msg.sender][assetId] = updated;

        emit ShieldedDeposit(assetId, commitment, leafIndex, newRoot);
        emit EncryptedBalanceUpdated(msg.sender, assetId, updated);
    }

    /// @notice Privately withdraw a shielded note using a Groth16 NoteWithdraw ZK proof.
    function withdraw(
        uint256[2] calldata pA,
        uint256[2][2] calldata pB,
        uint256[2] calldata pC,
        uint256 root,
        uint256 nullifierHash,
        address recipient,
        uint8 assetId,
        uint256 amount
    ) external {
        address token = assets[assetId];
        require(token != address(0), "UNKNOWN_ASSET");
        require(knownRoots[root], "UNKNOWN_ROOT");
        require(!nullifierSpent[nullifierHash], "NULLIFIER_SPENT");

        uint256[5] memory pubSignals = [
            root,
            nullifierHash,
            uint256(uint160(recipient)),
            uint256(assetId),
            amount
        ];

        require(withdrawVerifier.verifyProof(pA, pB, pC, pubSignals), "INVALID_ZK_PROOF");

        nullifierSpent[nullifierHash] = true;
        require(MockTokenizedEquity(token).transfer(recipient, amount), "TRANSFER_FAILED");

        emit ShieldedWithdraw(assetId, nullifierHash, recipient, amount);
    }

    /// @notice Called by OpaqueBatchExchange after encrypted batch clearing.
    function applyEncryptedSettlement(
        address trader,
        uint8 assetId,
        euint256 newEncryptedBalance
    ) external onlyExchange {
        _encryptedBalances[trader][assetId] = newEncryptedBalance;
        emit EncryptedBalanceUpdated(trader, assetId, newEncryptedBalance);
    }

    function getEncryptedBalance(address trader, uint8 assetId) external view returns (euint256) {
        return _encryptedBalances[trader][assetId];
    }

    function noteCount() external view returns (uint256) {
        return noteCommitments.length;
    }
}
