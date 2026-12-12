# OPAQUE

**Private Execution. Public Proof.**

A sealed-bid batch exchange for tokenized stocks on **Base** where balances sit in shielded notes, orders match on encrypted state with zero reveals, and your trading track record is provable in Zero Knowledge without exposing a single trade.

## Architecture

- **`web/`** — Next.js 16 + Tailwind CSS + `Bebas Neue` + procedural SVG/CSS glitch-redaction UI + live in-browser BN254 Groth16 proving (`snarkjs` + `circomlibjs`).
- **`circuits/`** — Circom 2 Groth16 circuits:
  - `TrackRecord.circom` — Proves `12M return >= X%`, `max single-stock weight <= Y%`, and `0 restricted/insider tickers` over up to 16 private settled trades bound to a Poseidon commitment.
  - `NoteWithdraw.circom` — Proves ownership of an unspent shielded note in a 16-level Poseidon Merkle tree with nullifier replay protection.
- **`contracts/`** — Foundry (Solidity 0.8.24) targeting **Base Sepolia**:
  - `OpaqueVault.sol` — Encrypted `euint256` balances + shielded Poseidon notes + `NoteWithdrawVerifier`.
  - `OpaqueBatchExchange.sol` — Zero-reveal sealed-bid encrypted orderbook & homomorphic batch clearing.
  - `TrackRecordRegistry.sol` — Onchain Groth16 verification & immutable public track-record attestations (`TrackRecordVerifier`).
  - `MockTokenizedEquity.sol` — Testnet `USDC`, `tNVDA`, `tAAPL`, `tTSLA`, `tSPY`.

## Deployed Contracts (Base Sepolia · Chain `84532`)

| Contract | Address |
| --- | --- |
| `OpaqueVault` | [`0x2C48CC0091207Ec27C2498f1Cc263F6456bDeCAC`](https://sepolia.basescan.org/address/0x2C48CC0091207Ec27C2498f1Cc263F6456bDeCAC) |
| `OpaqueBatchExchange` | [`0x0fe873D108d2e0DDcA1CE40E83De6177d4162058`](https://sepolia.basescan.org/address/0x0fe873D108d2e0DDcA1CE40E83De6177d4162058) |
| `TrackRecordRegistry` | [`0xC6848baFD39Ac283494847F8d6fD82dDe6773164`](https://sepolia.basescan.org/address/0xC6848baFD39Ac283494847F8d6fD82dDe6773164) |
| `TrackRecordVerifier` | [`0x739d2A28a619011F872697a087D4bc760169C860`](https://sepolia.basescan.org/address/0x739d2A28a619011F872697a087D4bc760169C860) |
| `NoteWithdrawVerifier` | [`0xBf82d7415a6cD5d042Ad1250Ab8808305914299F`](https://sepolia.basescan.org/address/0xBf82d7415a6cD5d042Ad1250Ab8808305914299F) |
| `USDC` | `0xbaBd293c8A7D57f44197D647B29f09059b53D554` |
| `tNVDA` | `0xA376dc269D39A8118d3e4DA4AE71dB27beBC9371` |
| `tAAPL` | `0x9cc6a6527e7b63aEF0B9c8c1ED38e613233b199A` |
| `tTSLA` | `0x52840789cC42BEDC493bE1EC7F796e24b0DD09BE` |
| `tSPY` | `0x9534ef1E36fC8B6eB37a492C1516b932f83F4583` |

## Quick Start

### 1. Web App (with live in-browser ZK proving)
```bash
cd web
pnpm install
pnpm dev
```

### 2. ZK Circuits
```bash
cd circuits
pnpm install
node test/circuits.test.mjs
```

### 3. Smart Contracts & Base Sepolia Deploy
```bash
cd contracts
forge test -vv
# Deploy to Base Sepolia:
# PRIVATE_KEY=0x... forge script script/DeployOpaque.s.sol --rpc-url base_sepolia --broadcast
```
