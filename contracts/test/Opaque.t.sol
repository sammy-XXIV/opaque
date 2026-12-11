// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { Test } from "forge-std/Test.sol";
import { MockTokenizedEquity } from "../src/MockTokenizedEquity.sol";
import { OpaqueVault } from "../src/OpaqueVault.sol";
import { OpaqueBatchExchange } from "../src/OpaqueBatchExchange.sol";
import { TrackRecordRegistry } from "../src/TrackRecordRegistry.sol";
import { TrackRecordVerifier } from "../src/verifiers/TrackRecordVerifier.sol";
import { NoteWithdrawVerifier } from "../src/verifiers/NoteWithdrawVerifier.sol";
import { euint256 } from "../src/interfaces/ConfidentialTypes.sol";

contract OpaqueTest is Test {
    MockTokenizedEquity usdc;
    MockTokenizedEquity tNvda;
    TrackRecordVerifier trVerifier;
    NoteWithdrawVerifier nwVerifier;
    OpaqueVault vault;
    OpaqueBatchExchange exchange;
    TrackRecordRegistry registry;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address recipient = address(0xBEEF);

    function setUp() public {
        usdc = new MockTokenizedEquity("USD Coin", "USDC", 6);
        tNvda = new MockTokenizedEquity("NVIDIA Tokenized", "tNVDA", 18);

        trVerifier = new TrackRecordVerifier();
        nwVerifier = new NoteWithdrawVerifier();

        vault = new OpaqueVault(address(nwVerifier));
        exchange = new OpaqueBatchExchange(address(vault));
        registry = new TrackRecordRegistry(address(trVerifier));

        vault.setExchange(address(exchange));
        vault.registerAsset(0, address(usdc));
        vault.registerAsset(1, address(tNvda));
    }

    function testShieldedDepositAndRealZkWithdraw() public {
        uint256 root = 0x004cef232866432d0552d2015b3e34cea1b285bae9a2febba587fcf04be757d8;
        uint256 nullifierHash = 0x0f760bde55c784b8357be04c2b676a33323a49688a3ff5f3ddaad32597c005f3;
        uint256 amount = 25000;

        vm.startPrank(alice);
        usdc.faucet(50000);
        usdc.approve(address(vault), 25000);
        vault.deposit(0, amount, keccak256("note_commitment_0"), root);
        vm.stopPrank();

        assertEq(usdc.balanceOf(address(vault)), 25000);
        assertTrue(vault.knownRoots(root));

        uint256[2] memory pA = [
            uint256(0x2d849003f95c4080a459e9738d6291b56c3c85ac7b3dc2190d98f9b03efec12d),
            uint256(0x0cbfa534b2ebc26b3a42cf32f902cfbe6430de700419697eea34ef4ba799471b)
        ];
        uint256[2][2] memory pB = [
            [
                uint256(0x0a89032c217ccb3ba3774d7de8e65f425f514aa871f9615f72abff85fe58ef24),
                uint256(0x0830331c28fd056ec6c0ff758a97e8ae9373b898707f25b3d18d7a053ca7ada1)
            ],
            [
                uint256(0x00693017bf92511fbfcafdab01c94bf39d0d14e5ec377873e13617296666145d),
                uint256(0x1541430d103e0a4fc41e2b5e268dcee0c9853199457400a32726047b9c662a6c)
            ]
        ];
        uint256[2] memory pC = [
            uint256(0x22aa0dd3a73957733e08999990549a5ead0b58433a3d7a52a6ee78e7e4a2fe98),
            uint256(0x1af16f1286b187a0425cf2b81ec565cf8f8a96d50ade804b46415f0d0a6b8520)
        ];

        // Relayer / anyone can submit valid ZK withdrawal proof to recipient
        vault.withdraw(pA, pB, pC, root, nullifierHash, recipient, 0, amount);
        assertEq(usdc.balanceOf(recipient), 25000);
        assertTrue(vault.nullifierSpent(nullifierHash));

        // Replay must revert
        vm.expectRevert("NULLIFIER_SPENT");
        vault.withdraw(pA, pB, pC, root, nullifierHash, recipient, 0, amount);
    }

    function testSealedBatchOrderAndEncryptedClearing() public {
        euint256 beforeBal = vault.getEncryptedBalance(alice, 1);

        vm.prank(alice);
        bytes32 h1 = exchange.submitSealedOrder(1, hex"a1b2c3d4", hex"11223344", hex"01");
        assertTrue(h1 != bytes32(0));

        vm.prank(bob);
        bytes32 h2 = exchange.submitSealedOrder(1, hex"d4c3b2a1", hex"44332211", hex"00");
        assertTrue(h2 != bytes32(0));

        assertEq(exchange.batchOrderCount(1, 1), 2);

        bytes32 root = exchange.clearBatch(1);
        assertTrue(root != bytes32(0));
        assertEq(exchange.batchSettlementRoots(1, 1), root);
        assertEq(exchange.currentEpoch(), 2);

        euint256 afterBal = vault.getEncryptedBalance(alice, 1);
        assertTrue(euint256.unwrap(afterBal) != euint256.unwrap(beforeBal));
    }

    function testRealTrackRecordGroth16Attestation() public {
        uint256[2] memory pA = [
            uint256(0x2dbf8e931dbb955c77f6a3125d9a5e70aa4b219cc22bbb7546d669727b31573f),
            uint256(0x18ea5d4d39b095190703e94e277053bd3f3fb74ff02edbf10bf0762da28765be)
        ];
        uint256[2][2] memory pB = [
            [
                uint256(0x00e65bbd099b7ca19687b315ba55513a637c3b9e63c3bacecb86bb4bcf27e578),
                uint256(0x09934002af2d0f34381b7bb4873f1fe7807b0b803bb27cb259bd596378ac2fc2)
            ],
            [
                uint256(0x068a35e8bd1f5b72ed833691c6d3a2c2fc04707c1f1149d67b237b45872ad2fc),
                uint256(0x0d001f28ac62623f2a1c7a7426314c0a001d8f1953db4c3c4e75d63f1cfed036)
            ]
        ];
        uint256[2] memory pC = [
            uint256(0x19e805dd054ec9fd06c1227e74cbfcf8e27d6a938116cb8898c1a2c0e3aef945),
            uint256(0x2de3d414925e7939f1e15b8b633a691aefb0111ad18fc705c20bbf8e453b5a3f)
        ];
        uint256[4] memory pubSignals = [
            uint256(0x2423f803cda5f0072db5b889e360ac61c19d39ba7513b79f181437c8dfc1de59),
            uint256(3000), // 30% min return
            uint256(1000), // 10% max concentration
            uint256(480)   // restricted insider tickers bitmask
        ];

        vm.prank(alice);
        bytes32 attId = registry.submitTrackRecordProof(pA, pB, pC, pubSignals);

        (
            address prover,
            uint256 commitment,
            uint256 minRet,
            uint256 maxConc,
            uint256 mask,
            ,
            bool valid
        ) = registry.attestations(attId);

        assertTrue(valid);
        assertEq(prover, alice);
        assertEq(commitment, pubSignals[0]);
        assertEq(minRet, 3000);
        assertEq(maxConc, 1000);
        assertEq(mask, 480);

        // Tampered public signal (forging 50% return) must revert
        pubSignals[1] = 5000;
        vm.expectRevert("INVALID_TRACK_RECORD_PROOF");
        registry.submitTrackRecordProof(pA, pB, pC, pubSignals);
    }
}
