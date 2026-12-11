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
