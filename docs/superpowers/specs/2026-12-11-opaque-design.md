# Opaque — Design Specification

**Date:** 2026-12-11  
**Target Network:** Base Sepolia (`chainId: 84532`)  
**Repository:** `sammy-XXIV/opaque`

---

## 1. Product Summary

**One-liner:** A private trading venue for tokenized stocks where your trades stay hidden, but your track record is provable.

**Opaque** is a sealed-bid batch exchange for onchain equities (`tNVDA`, `tAAPL`, `tTSLA`, `tSPY` settled in `USDC`) on Base. Balances sit in encrypted state and shielded note commitments, orders are matched on encrypted state with **zero reveals**, and only a batch settlement commitment goes public. Traders can generate client-side Groth16 ZK proofs of their trading track record without revealing a single trade (e.g., 12-month return `>= 30%`, max single-stock concentration `<= 10%`, zero trades in insider/restricted names).

---

## 2. Visual Identity & UI Direction

Inspired by classified redacted financial dossiers and procedural pixel-glitch censorship (implemented purely in CSS/SVG/Canvas — no static raster overlays):

- **Color Palette:**
  - Canvas: Crisp editorial white / off-white (`#FAFAFA` / `#FFFFFF`) with hairline ink dividers (`#E4E4E0` / `#0A0A0A`).
  - Redaction / Encrypted State: Solid pitch-black (`#050505`) blocks representing shielded balances, sealed orders, and hidden trade rows.
  - Glitch Chromatic Fringe: Subtle cyan (`#00E5C3`) and magenta (`#FF2A85`) 1–2px horizontal scanline/edge dispersion strictly along redacted edges and active encryption transitions.
  - Verification Accent: Signal emerald (`#059669`) for cryptographically verified Groth16 claims and Base Sepolia settlement stamps.
- **Typography:**
  - **Display (`Bebas Neue`):** All uppercase hero headlines, brand wordmark (`OPAQUE`), ticker symbols (`tNVDA`, `tAAPL`, `tTSLA`, `tSPY`), batch numbers (`BATCH #042`), and big metric readouts (`+34.2%`).
  - **Mono (`JetBrains Mono`):** Ciphertext handles, Poseidon commitments, nullifiers, Groth16 proof hashes, prices, timestamps, and BaseScan transaction hashes (tabular numerals).
  - **Body (`Inter`):** Clean, sparse secondary labels and descriptions.
- **Signature Component — `<GlitchRedact />`:**
  - Pure CSS + inline SVG procedural pixel-glitch redaction bar/block with horizontal scanline notches, scattered edge micro-pixels, and subtle cyan/magenta RGB edge fringing.
  - States:
    - `sealed`: Solid black glitch-edged redaction bar (used for hidden orderbook depth, counterparty fills, and redacted trades on `/verify/[id]`).
    - `decryptable`: Interactive redaction bar for the user's own balances/trades — clicking or toggling "Decrypt Locally" triggers a brief scanline glitch transition and reveals plaintext locally.
    - `proving`: Animated horizontal scanline sweep while `snarkjs` computes a Groth16 witness and proof.

---

## 3. Monorepo Architecture

```text
opaque/
├── web/                  # Next.js 15 (App Router) + Tailwind CSS + wagmi/viem + snarkjs
├── circuits/             # Circom 2 + snarkjs (TrackRecord & NoteWithdraw)
├── contracts/            # Foundry + @inco/lightning (Base Sepolia)
└── docs/superpowers/     # Specs & implementation plans
```

### Build Order
1. **Phase 1 — Frontend UI (`web/`):** Complete interactive Next.js application with Bebas Neue + procedural pixel-glitch aesthetic and a realistic client-side state/simulation engine so every workflow is immediately demoable.
2. **Phase 2 — ZK Circuits (`circuits/`):** Real Circom 2 Groth16 circuits compiled to browser WASM + `.zkey` + Solidity verifiers, wired directly into `/prove` and `/verify/[id]`.
3. **Phase 3 — Smart Contracts (`contracts/`):** Foundry + `@inco/lightning` encrypted vault, sealed-bid batch exchange, and Groth16 verifiers deployed to Base Sepolia and wired into `web/`.

---

## 4. Phase 1: Frontend UI Specification (`web/`)

### Navigation & Routes
Top bar with `OPAQUE` wordmark (`Bebas Neue`), minimal navigation (`TRADE`, `VAULT`, `PROVE`, `VERIFY`), live Base Sepolia network pill + Batch Epoch countdown pill, and Wallet Connect / Demo Wallet toggle.

1. **`/` — Editorial Landing / Entry**
   - Full-bleed stark white canvas with a monumental `Bebas Neue` headline (`TRADE IN THE DARK. PROVE IN THE LIGHT.`) featuring procedural `<GlitchRedact />` black bars slicing through sensitive words/numbers that glitch on hover.
   - Live interactive "Redacted vs. Proven" preview card showing 4 redacted trade rows producing 3 verified green ZK claim stamps.
   - Direct CTAs into `/trade` and `/prove`.

2. **`/trade` — Sealed-Bid Batch Terminal**
   - **Equity Ticker Strip:** `tNVDA`, `tAAPL`, `tTSLA`, `tSPY` with reference oracle price, 24h delta, and current batch ID.
   - **Sealed Batch Chamber (Center):** Instead of a leaked public orderbook, displays the active Batch Epoch countdown, count of sealed orders, and a stack of `<GlitchRedact />` ciphertext strips (`0x8f3a...euint256`) — proving zero price/size visibility. Includes a `CLEAR BATCH` action (for instant demo clearing) and a compact price-reference chart.
   - **Encrypted Order Ticket (Right):** Buy/Sell toggle, limit price (`USDC`), quantity, estimated notional, and `ENCRYPT & SEAL ORDER` button. Submitting shows the encrypted `euint256` handle before adding it to the sealed batch.
   - **Public Settlement Tape (Bottom):** Table of cleared batches showing only `Batch #`, `Asset`, `Cleared Timestamp`, `Settlement Root`, `ZK Proof Status`, and `BaseScan` link — zero individual fills or wallet addresses.

3. **`/vault` — Shielded Notes & Encrypted Balances**
   - **Testnet Faucet Bar:** One-click mint for mock `USDC` and tokenized equities (`tNVDA`, `tAAPL`, `tTSLA`, `tSPY`).
   - **Shielded Balances Table:** Shows each asset with its `<GlitchRedact />` encrypted `euint256` balance and a `DECRYPT LOCALLY (EIP-712)` toggle to unmask/remask balances.
   - **Deposit / Withdraw Panel:**
     - Deposit: Public ERC-20 → encrypted balance + Poseidon note commitment (`Poseidon(assetId, amount, owner, salt)`).
     - Withdraw: Spend a shielded note via ZK nullifier proof without linking to the deposit address.

4. **`/prove` — ZK Track Record Studio**
   - **Left Column — Private Local Ledger (`LOCAL ONLY — NEVER LEAVES BROWSER`):** Displays the trader's settled private trades (seeded with a realistic 12-month equity trade history + any trades settled in `/trade`), with a toggle to redact/unmask locally.
   - **Right Column — Claim Builder & Groth16 Prover:**
     - Toggleable claims with configurable thresholds:
       1. **12-Month Return** `>= [30]%`
       2. **Max Single-Stock Concentration** `<= [10]%`
       3. **Zero Insider / Restricted Tickers** (displays the public restricted ticker bitmap/list, e.g., `tACME`, `tRESTR`)
     - `GENERATE GROTH16 PROOF` CTA → triggers glitch-scanline proving animation → outputs real proof payload, public signals, proving time, and `PUBLISH ON BASE SEPOLIA` + `COPY VERIFY LINK` actions.

5. **`/verify/[id]` — Public Allocator Verifier**
   - Clean, printable/shareable dossier card for LPs, funds, or counterparties.
   - Displays: Trader pseudonym/commitment, 3 large `Bebas Neue` verified claim stamps (`RETURN >= 30%`, `MAX WEIGHT <= 10%`, `CLEAN BOOK`), **redacted trade block** (solid glitch-edged black block labeled `14 TRADES REDACTED — ZERO KNOWLEDGE`), Groth16 proof hash, Base Sepolia attestation tx, and a `VERIFY PROOF LOCALLY` button that re-runs verification in-browser.

---

## 5. Phase 2: ZK Circuits Specification (`circuits/`)

Implemented in **Circom 2** (`circomlib` Poseidon + comparators) with **Groth16** over BN254 via `snarkjs`:

1. **`TrackRecord.circom`:**
   - **Private inputs:** Up to `N = 16` settled trade records (`assetId`, `entryNotional`, `exitNotional`, `maxWeightBps`, `salt`) + portfolio initial equity.
   - **Public inputs:** `portfolioCommitment` (Poseidon root of the trade notes), `minReturnBps`, `maxConcentrationBps`, `restrictedAssetBitmask`.
   - **Constraints:**
     - Verifies commitment hash matches all `N` trade records.
     - Computes aggregate PnL return in basis points and constrains `actualReturnBps >= minReturnBps`.
     - For every active trade, constrains `trade.maxWeightBps <= maxConcentrationBps`.
     - For every active trade, constrains `(restrictedAssetBitmask & (1 << trade.assetId)) == 0`.
2. **`NoteWithdraw.circom`:**
   - Proves knowledge of `(assetId, amount, secret, nullifier)` matching a Poseidon commitment in the onchain Merkle tree (depth 16) and outputs `nullifierHash` + `recipient` + `amount`.

Artifacts (`*.wasm`, `*.zkey`, `verification_key.json`) are copied to `web/public/zk/` for sub-second in-browser proving, and `Groth16Verifier.sol` contracts are exported to `contracts/src/verifiers/`.

---

## 6. Phase 3: Smart Contracts Specification (`contracts/`)

Built with **Foundry** (Solidity `0.8.24`) using **`@inco/lightning`** on **Base Sepolia**:

1. **`MockTokenizedEquity.sol`:** Mintable ERC-20 factory/tokens for `USDC`, `tNVDA`, `tAAPL`, `tTSLA`, `tSPY` with public testnet faucet.
2. **`OpaqueVault.sol`:**
   - Holds encrypted user balances (`mapping(address => mapping(uint8 => euint256))`) via `@inco/lightning`.
   - Tracks Poseidon shielded note commitments in an incremental Merkle tree and spent nullifiers (`mapping(bytes32 => bool)`).
   - `deposit(uint8 assetId, uint256 amount, bytes32 commitment)`
   - `withdraw(uint8 assetId, uint256 amount, bytes32 nullifier, address recipient, uint256[8] calldata zkProof)`
3. **`OpaqueBatchExchange.sol`:**
   - `submitSealedOrder(uint8 assetId, bytes calldata encryptedPrice, bytes calldata encryptedQty, bytes calldata encryptedIsBuy)` — converts ciphertexts to `euint256`/`ebool` via Inco Lightning; zero plaintext order data emitted.
   - `clearBatch(uint8 assetId)` — matches overlapping encrypted orders in the current epoch using `e.ge`, `e.min`, `e.select`, updates encrypted trader balances in `OpaqueVault`, increments epoch, and emits only `(epochId, assetId, orderCount, settlementRoot)`.
4. **`TrackRecordRegistry.sol`:**
   - Verifies `TrackRecord` Groth16 proofs via `TrackRecordVerifier.sol`.
   - Stores verified public claim attestations (`attestationId => { traderCommitment, minReturnBps, maxConcentrationBps, restrictedBitmask, verifiedAt, txHash }`) queryable by `/verify/[id]`.

---

## 7. Verification & Testing Plan

- **Phase 1 (UI):** `pnpm --filter web build` (zero TypeScript/Next.js build errors), responsive visual check across `/`, `/trade`, `/vault`, `/prove`, and `/verify/[id]`, interactive E2E click-through of sealed order submission, batch clear, balance decryption, and proof generation.
- **Phase 2 (Circuits):** Witness generation + Groth16 prove/verify tests for valid claims AND failing-constraint tests (return below threshold, concentration above limit, restricted ticker present).
- **Phase 3 (Contracts):** `forge test -vvv` covering vault deposit/withdraw, nullifier replay protection, encrypted batch order matching, and onchain Groth16 track-record verification, followed by Base Sepolia deployment & contract address wiring.
