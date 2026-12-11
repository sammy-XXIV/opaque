import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";
import { buildPoseidon } from "circomlibjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BUILD_DIR = path.join(ROOT, "build");
const N = 16;
const PNL_OFFSET = 1_000_000n;

async function computePortfolioCommitment(poseidon, traderSecret, startingEquity, trades) {
  const F = poseidon.F;
  let acc = poseidon([BigInt(traderSecret), BigInt(startingEquity)]);
  for (let i = 0; i < N; i++) {
    const t = trades[i] ?? { assetId: 0, pnlUsd: 0, maxWeightBps: 0 };
    acc = poseidon([
      acc,
      BigInt(t.assetId),
      BigInt(t.pnlUsd) + PNL_OFFSET,
      BigInt(t.maxWeightBps),
    ]);
  }
  return F.toObject(acc).toString();
}

function buildTrackRecordInput(portfolioCommitment, opts) {
  const assetIds = [];
  const pnlShift = [];
  const maxWeightBps = [];
  for (let i = 0; i < N; i++) {
    const t = opts.trades[i] ?? { assetId: 0, pnlUsd: 0, maxWeightBps: 0 };
    assetIds.push(String(t.assetId));
    pnlShift.push((BigInt(t.pnlUsd) + PNL_OFFSET).toString());
    maxWeightBps.push(String(t.maxWeightBps));
  }
  return {
    portfolioCommitment,
    minReturnBps: String(opts.minReturnBps),
    maxConcentrationBps: String(opts.maxConcentrationBps),
    restrictedAssetBitmask: String(opts.restrictedAssetBitmask),
    traderSecret: String(opts.traderSecret),
    startingEquity: String(opts.startingEquity),
    assetIds,
    pnlShift,
    maxWeightBps,
  };
}

async function testTrackRecord(poseidon) {
  const wasm = path.join(BUILD_DIR, "TrackRecord_js", "TrackRecord.wasm");
  const zkey = path.join(BUILD_DIR, "TrackRecord_final.zkey");
  const vkey = JSON.parse(fs.readFileSync(path.join(BUILD_DIR, "TrackRecord_vkey.json"), "utf8"));

  const validTrades = [
    { assetId: 1, pnlUsd: 2697, maxWeightBps: 880 },
    { assetId: 2, pnlUsd: 1246, maxWeightBps: 760 },
    { assetId: 4, pnlUsd: 1143, maxWeightBps: 940 },
    { assetId: 3, pnlUsd: 1350, maxWeightBps: 690 },
    { assetId: 1, pnlUsd: 2822, maxWeightBps: 910 },
    { assetId: 2, pnlUsd: 1086, maxWeightBps: 810 },
    { assetId: 4, pnlUsd: 1003, maxWeightBps: 930 },
    { assetId: 1, pnlUsd: 2033, maxWeightBps: 890 },
    { assetId: 3, pnlUsd: 1481, maxWeightBps: 730 },
  ];
  // Total PnL = 14861 on 42000 starting equity => 35.38% return; max weight = 9.4%; restricted bits 5..8 = 480
  const traderSecret = 9876543210123456789n;
  const startingEquity = 42000;
  const restrictedMask = (1 << 5) | (1 << 6) | (1 << 7) | (1 << 8); // 480

  const commitment = await computePortfolioCommitment(
    poseidon,
    traderSecret,
    startingEquity,
    validTrades
  );

  // 1. Valid proof: return >= 30%, maxWeight <= 10%, clean book
  const t0 = Date.now();
  const inputValid = buildTrackRecordInput(commitment, {
    trades: validTrades,
    traderSecret,
    startingEquity,
    minReturnBps: 3000,
    maxConcentrationBps: 1000,
    restrictedAssetBitmask: restrictedMask,
  });
  const { proof, publicSignals } = await snarkjs.groth16.fullProve(inputValid, wasm, zkey);
  const ok = await snarkjs.groth16.verify(vkey, publicSignals, proof);
  assert.equal(ok, true, "Valid TrackRecord proof must verify");
  console.log(`[PASS] TrackRecord valid proof verified in ${Date.now() - t0}ms`);

  // 2. Failing case: demanding return >= 50% must fail constraints
  await assert.rejects(async () => {
    const badReturn = buildTrackRecordInput(commitment, {
      trades: validTrades,
      traderSecret,
      startingEquity,
      minReturnBps: 5000,
      maxConcentrationBps: 1000,
      restrictedAssetBitmask: restrictedMask,
    });
    await snarkjs.groth16.fullProve(badReturn, wasm, zkey);
  }, "Return below threshold must fail witness generation");
  console.log("[PASS] TrackRecord rejects insufficient return (>= 50%)");

  // 3. Failing case: demanding max weight <= 8% (actual max is 9.4%) must fail
  await assert.rejects(async () => {
    const badWeight = buildTrackRecordInput(commitment, {
      trades: validTrades,
      traderSecret,
      startingEquity,
      minReturnBps: 3000,
      maxConcentrationBps: 800,
      restrictedAssetBitmask: restrictedMask,
    });
    await snarkjs.groth16.fullProve(badWeight, wasm, zkey);
  }, "Concentration above limit must fail witness generation");
  console.log("[PASS] TrackRecord rejects concentration violation (<= 8%)");

  // 4. Failing case: restricted insider ticker present (assetId = 5) must fail
  const insiderTrades = [...validTrades, { assetId: 5, pnlUsd: 500, maxWeightBps: 200 }];
  const insiderCommit = await computePortfolioCommitment(
    poseidon,
    traderSecret,
    startingEquity,
    insiderTrades
  );
  await assert.rejects(async () => {
    const badInsider = buildTrackRecordInput(insiderCommit, {
      trades: insiderTrades,
      traderSecret,
      startingEquity,
      minReturnBps: 3000,
      maxConcentrationBps: 1000,
      restrictedAssetBitmask: restrictedMask,
    });
    await snarkjs.groth16.fullProve(badInsider, wasm, zkey);
  }, "Restricted insider ticker must fail witness generation");
  console.log("[PASS] TrackRecord rejects restricted insider ticker (assetId=5)");
}

async function testNoteWithdraw(poseidon) {
  const F = poseidon.F;
  const wasm = path.join(BUILD_DIR, "NoteWithdraw_js", "NoteWithdraw.wasm");
  const zkey = path.join(BUILD_DIR, "NoteWithdraw_final.zkey");
  const vkey = JSON.parse(fs.readFileSync(path.join(BUILD_DIR, "NoteWithdraw_vkey.json"), "utf8"));

  const assetId = 1n;
  const amount = 25000n;
  const nullifier = 112233445566778899n;
  const secret = 998877665544332211n;
  const recipient = BigInt("0x71C94A2F08B3E61D9A4E");

  const commitment = F.toObject(poseidon([assetId, amount, nullifier, secret]));
  const nullifierHash = F.toObject(poseidon([nullifier, secret]));

  // Build 16-level Merkle path with leaf at index 0
  const pathElements = [];
  const pathIndices = [];
  let cur = commitment;
  for (let i = 0; i < 16; i++) {
    const sibling = BigInt(i + 100);
    pathElements.push(sibling.toString());
    pathIndices.push("0");
    cur = F.toObject(poseidon([cur, sibling]));
  }
  const root = cur.toString();

  const t0 = Date.now();
  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    {
      root,
      nullifierHash: nullifierHash.toString(),
      recipient: recipient.toString(),
      assetId: assetId.toString(),
      amount: amount.toString(),
      nullifier: nullifier.toString(),
      secret: secret.toString(),
      pathElements,
      pathIndices,
    },
    wasm,
    zkey
  );
  const ok = await snarkjs.groth16.verify(vkey, publicSignals, proof);
  assert.equal(ok, true, "Valid NoteWithdraw proof must verify");
  console.log(`[PASS] NoteWithdraw valid proof verified in ${Date.now() - t0}ms`);
}

async function main() {
  const poseidon = await buildPoseidon();
  await testTrackRecord(poseidon);
  await testNoteWithdraw(poseidon);
  console.log("\nALL ZK CIRCUIT TESTS PASSED.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
