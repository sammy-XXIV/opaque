import path from "node:path";
import * as snarkjs from "snarkjs";
import { buildPoseidon } from "circomlibjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BUILD_DIR = path.join(ROOT, "build");
const N = 16;
const PNL_OFFSET = 1_000_000n;

async function main() {
  const poseidon = await buildPoseidon();
  const F = poseidon.F;

  // 1. TrackRecord real proof
  const trades = [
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
  const traderSecret = 9876543210123456789n;
  const startingEquity = 42000n;
  const restrictedMask = 480n;

  let acc = poseidon([traderSecret, startingEquity]);
  const assetIds = [];
  const pnlShift = [];
  const maxWeightBps = [];
  for (let i = 0; i < N; i++) {
    const t = trades[i] ?? { assetId: 0, pnlUsd: 0, maxWeightBps: 0 };
    acc = poseidon([acc, BigInt(t.assetId), BigInt(t.pnlUsd) + PNL_OFFSET, BigInt(t.maxWeightBps)]);
    assetIds.push(String(t.assetId));
    pnlShift.push((BigInt(t.pnlUsd) + PNL_OFFSET).toString());
    maxWeightBps.push(String(t.maxWeightBps));
  }
  const portfolioCommitment = F.toObject(acc).toString();

  const tr = await snarkjs.groth16.fullProve(
    {
      portfolioCommitment,
      minReturnBps: "3000",
      maxConcentrationBps: "1000",
      restrictedAssetBitmask: restrictedMask.toString(),
      traderSecret: traderSecret.toString(),
      startingEquity: startingEquity.toString(),
      assetIds,
      pnlShift,
      maxWeightBps,
    },
    path.join(BUILD_DIR, "TrackRecord_js", "TrackRecord.wasm"),
    path.join(BUILD_DIR, "TrackRecord_final.zkey")
  );
  const trCall = await snarkjs.groth16.exportSolidityCallData(tr.proof, tr.publicSignals);

  // 2. NoteWithdraw real proof
  const assetId = 0n; // USDC
  const amount = 25000n;
  const nullifier = 112233445566778899n;
  const secret = 998877665544332211n;
  const recipient = BigInt("0x000000000000000000000000000000000000BEEF");

  const commitment = F.toObject(poseidon([assetId, amount, nullifier, secret]));
  const nullifierHash = F.toObject(poseidon([nullifier, secret]));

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

  const nw = await snarkjs.groth16.fullProve(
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
    path.join(BUILD_DIR, "NoteWithdraw_js", "NoteWithdraw.wasm"),
    path.join(BUILD_DIR, "NoteWithdraw_final.zkey")
  );
  const nwCall = await snarkjs.groth16.exportSolidityCallData(nw.proof, nw.publicSignals);

  console.log("TRACK_RECORD_CALLDATA=" + trCall);
  console.log("NOTE_WITHDRAW_CALLDATA=" + nwCall);
  process.exit(0);
}

main();
