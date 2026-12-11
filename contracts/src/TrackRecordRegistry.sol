// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { TrackRecordVerifier } from "./verifiers/TrackRecordVerifier.sol";

/// @title TrackRecordRegistry
/// @notice Verifies Groth16 ZK track-record proofs on Base Sepolia and stores public attestations
///         without revealing any underlying trades, tickers, or positions.
contract TrackRecordRegistry {
    TrackRecordVerifier public immutable verifier;

    struct Attestation {
        address prover;
        uint256 portfolioCommitment;
        uint256 minReturnBps;
        uint256 maxConcentrationBps;
        uint256 restrictedAssetBitmask;
        uint64 verifiedAt;
        bool valid;
    }

    mapping(bytes32 => Attestation) public attestations;

    event TrackRecordAttested(
        bytes32 indexed attestationId,
        address indexed prover,
        uint256 portfolioCommitment,
        uint256 minReturnBps,
        uint256 maxConcentrationBps,
        uint256 restrictedAssetBitmask
    );

    constructor(address _verifier) {
        verifier = TrackRecordVerifier(_verifier);
    }

    /// @notice Verify a Groth16 TrackRecord proof and record an immutable public attestation.
    function submitTrackRecordProof(
        uint256[2] calldata pA,
        uint256[2][2] calldata pB,
        uint256[2] calldata pC,
        uint256[4] calldata pubSignals
    ) external returns (bytes32 attestationId) {
        require(verifier.verifyProof(pA, pB, pC, pubSignals), "INVALID_TRACK_RECORD_PROOF");

        attestationId = keccak256(
            abi.encodePacked(
                msg.sender,
                pubSignals[0],
                pubSignals[1],
                pubSignals[2],
                pubSignals[3],
                block.timestamp
            )
        );

        attestations[attestationId] = Attestation({
            prover: msg.sender,
            portfolioCommitment: pubSignals[0],
            minReturnBps: pubSignals[1],
            maxConcentrationBps: pubSignals[2],
            restrictedAssetBitmask: pubSignals[3],
            verifiedAt: uint64(block.timestamp),
            valid: true
        });

        emit TrackRecordAttested(
            attestationId,
            msg.sender,
            pubSignals[0],
            pubSignals[1],
            pubSignals[2],
            pubSignals[3]
        );
    }
}
