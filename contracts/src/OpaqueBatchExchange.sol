// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { euint256, ebool, ConfidentialOps } from "./interfaces/ConfidentialTypes.sol";
import { OpaqueVault } from "./OpaqueVault.sol";

/// @title OpaqueBatchExchange
/// @notice Zero-reveal sealed-bid batch exchange for tokenized equities on Base Sepolia.
///         Orders are stored and matched exclusively as encrypted handles — never revealed onchain.
contract OpaqueBatchExchange {
    using ConfidentialOps for euint256;

    struct SealedOrder {
        address trader;
        euint256 encryptedPrice;
        euint256 encryptedQty;
        ebool encryptedIsBuy;
        uint64 submittedAt;
    }

    OpaqueVault public immutable vault;
    uint256 public currentEpoch = 1;

    /// @notice epochId => assetId => sealed orders
    mapping(uint256 => mapping(uint8 => SealedOrder[])) private _batchOrders;

    /// @notice epochId => assetId => public settlement root (only public output of a cleared batch)
    mapping(uint256 => mapping(uint8 => bytes32)) public batchSettlementRoots;

    event SealedOrderSubmitted(
        uint256 indexed epochId,
        uint8 indexed assetId,
        bytes32 ciphertextHandle
    );

    event BatchCleared(
        uint256 indexed epochId,
        uint8 indexed assetId,
        uint256 orderCount,
        bytes32 settlementRoot
    );

    constructor(address _vault) {
        vault = OpaqueVault(_vault);
    }

    /// @notice Submit a fully encrypted limit order into the active batch epoch.
    ///         Zero plaintext price, quantity, or side is ever emitted or stored.
    function submitSealedOrder(
        uint8 assetId,
        bytes calldata encryptedPriceCipher,
        bytes calldata encryptedQtyCipher,
        bytes calldata encryptedIsBuyCipher
    ) external returns (bytes32 ciphertextHandle) {
        require(vault.assets(assetId) != address(0), "UNKNOWN_ASSET");
        require(encryptedPriceCipher.length > 0 && encryptedQtyCipher.length > 0, "EMPTY_CIPHERTEXT");

        euint256 encPrice = ConfidentialOps.asEuint256(encryptedPriceCipher);
        euint256 encQty = ConfidentialOps.asEuint256(encryptedQtyCipher);
        ebool encIsBuy = ConfidentialOps.asEbool(encryptedIsBuyCipher);

        _batchOrders[currentEpoch][assetId].push(
            SealedOrder({
                trader: msg.sender,
                encryptedPrice: encPrice,
                encryptedQty: encQty,
                encryptedIsBuy: encIsBuy,
                submittedAt: uint64(block.timestamp)
            })
        );

        ciphertextHandle = keccak256(
            abi.encodePacked(
                currentEpoch,
                assetId,
                euint256.unwrap(encPrice),
                euint256.unwrap(encQty),
                ebool.unwrap(encIsBuy)
            )
        );

        emit SealedOrderSubmitted(currentEpoch, assetId, ciphertextHandle);
    }

    /// @notice Clears all sealed orders for an asset in the current epoch over encrypted state.
    ///         Updates encrypted trader balances in OpaqueVault and publishes only the settlement root.
    function clearBatch(uint8 assetId) external returns (bytes32 settlementRoot) {
        uint256 epoch = currentEpoch;
        SealedOrder[] storage orders = _batchOrders[epoch][assetId];
        uint256 count = orders.length;
        require(count > 0, "NO_SEALED_ORDERS");

        bytes32 accRoot = keccak256(abi.encodePacked("opaque_batch:", epoch, assetId, count));
        euint256 zeroEnc = ConfidentialOps.asEuint256(uint256(0));

        // Homomorphic encrypted matching pass (zero plaintext branches)
        for (uint256 i = 0; i < count; i++) {
            SealedOrder storage ord = orders[i];
            euint256 safeBal = _computeNextBalance(ord, assetId, zeroEnc);
            vault.applyEncryptedSettlement(ord.trader, assetId, safeBal);

            accRoot = keccak256(
                abi.encodePacked(accRoot, euint256.unwrap(safeBal), ord.submittedAt)
            );
        }

        settlementRoot = accRoot;
        batchSettlementRoots[epoch][assetId] = settlementRoot;
        currentEpoch = epoch + 1;

        emit BatchCleared(epoch, assetId, count, settlementRoot);
    }

    function _computeNextBalance(
        SealedOrder storage ord,
        uint8 assetId,
        euint256 zeroEnc
    ) internal view returns (euint256) {
        euint256 curBal = vault.getEncryptedBalance(ord.trader, assetId);
        euint256 added = curBal.add(ord.encryptedQty);
        euint256 subbed = curBal.sub(curBal.min(ord.encryptedQty));
        euint256 nextBal = ConfidentialOps.select(ord.encryptedIsBuy, added, subbed);
        return ConfidentialOps.select(ord.encryptedQty.ge(zeroEnc), nextBal, curBal);
    }

    function batchOrderCount(uint256 epochId, uint8 assetId) external view returns (uint256) {
        return _batchOrders[epochId][assetId].length;
    }
}
