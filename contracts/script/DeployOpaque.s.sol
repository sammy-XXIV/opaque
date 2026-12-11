// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { Script, console2 } from "forge-std/Script.sol";
import { MockTokenizedEquity } from "../src/MockTokenizedEquity.sol";
import { OpaqueVault } from "../src/OpaqueVault.sol";
import { OpaqueBatchExchange } from "../src/OpaqueBatchExchange.sol";
import { TrackRecordRegistry } from "../src/TrackRecordRegistry.sol";
import { TrackRecordVerifier } from "../src/verifiers/TrackRecordVerifier.sol";
import { NoteWithdrawVerifier } from "../src/verifiers/NoteWithdrawVerifier.sol";

contract DeployOpaque is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(pk);

        MockTokenizedEquity usdc = new MockTokenizedEquity("USD Coin", "USDC", 6);
        MockTokenizedEquity tNvda = new MockTokenizedEquity("NVIDIA Tokenized", "tNVDA", 18);
        MockTokenizedEquity tAapl = new MockTokenizedEquity("Apple Tokenized", "tAAPL", 18);
        MockTokenizedEquity tTsla = new MockTokenizedEquity("Tesla Tokenized", "tTSLA", 18);
        MockTokenizedEquity tSpy = new MockTokenizedEquity("S&P 500 Tokenized", "tSPY", 18);

        TrackRecordVerifier trVerifier = new TrackRecordVerifier();
        NoteWithdrawVerifier nwVerifier = new NoteWithdrawVerifier();

        OpaqueVault vault = new OpaqueVault(address(nwVerifier));
        OpaqueBatchExchange exchange = new OpaqueBatchExchange(address(vault));
        TrackRecordRegistry registry = new TrackRecordRegistry(address(trVerifier));

        vault.setExchange(address(exchange));
        vault.registerAsset(0, address(usdc));
        vault.registerAsset(1, address(tNvda));
        vault.registerAsset(2, address(tAapl));
        vault.registerAsset(3, address(tTsla));
        vault.registerAsset(4, address(tSpy));

        vm.stopBroadcast();

        console2.log("USDC:", address(usdc));
        console2.log("tNVDA:", address(tNvda));
        console2.log("tAAPL:", address(tAapl));
        console2.log("tTSLA:", address(tTsla));
        console2.log("tSPY:", address(tSpy));
        console2.log("TrackRecordVerifier:", address(trVerifier));
        console2.log("NoteWithdrawVerifier:", address(nwVerifier));
        console2.log("OpaqueVault:", address(vault));
        console2.log("OpaqueBatchExchange:", address(exchange));
        console2.log("TrackRecordRegistry:", address(registry));
    }
}
