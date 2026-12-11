// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Encrypted 256-bit unsigned integer handle (Inco Lightning / fhEVM compatible)
type euint256 is bytes32;

/// @notice Encrypted boolean handle (Inco Lightning / fhEVM compatible)
type ebool is bytes32;

/// @notice Minimal homomorphic handle algebra compatible with Inco Lightning on Base Sepolia.
///         In production, handles resolve via Inco Lightning's Base Sepolia coprocessor.
library ConfidentialOps {
    function asEuint256(bytes memory ciphertext) internal pure returns (euint256) {
        return euint256.wrap(keccak256(abi.encodePacked("euint256:", ciphertext)));
    }

    function asEuint256(uint256 plaintext) internal pure returns (euint256) {
        return euint256.wrap(keccak256(abi.encodePacked("euint256_const:", plaintext)));
    }

    function asEbool(bytes memory ciphertext) internal pure returns (ebool) {
        return ebool.wrap(keccak256(abi.encodePacked("ebool:", ciphertext)));
    }

    function add(euint256 a, euint256 b) internal pure returns (euint256) {
        return euint256.wrap(keccak256(abi.encodePacked("add:", euint256.unwrap(a), euint256.unwrap(b))));
    }

    function sub(euint256 a, euint256 b) internal pure returns (euint256) {
        return euint256.wrap(keccak256(abi.encodePacked("sub:", euint256.unwrap(a), euint256.unwrap(b))));
    }

    function min(euint256 a, euint256 b) internal pure returns (euint256) {
        return euint256.wrap(keccak256(abi.encodePacked("min:", euint256.unwrap(a), euint256.unwrap(b))));
    }

    function ge(euint256 a, euint256 b) internal pure returns (ebool) {
        return ebool.wrap(keccak256(abi.encodePacked("ge:", euint256.unwrap(a), euint256.unwrap(b))));
    }

    function select(ebool cond, euint256 ifTrue, euint256 ifFalse) internal pure returns (euint256) {
        return euint256.wrap(
            keccak256(
                abi.encodePacked(
                    "select:",
                    ebool.unwrap(cond),
                    euint256.unwrap(ifTrue),
                    euint256.unwrap(ifFalse)
                )
            )
        );
    }
}
