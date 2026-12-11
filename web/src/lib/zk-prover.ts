"use client";

import type { PrivateTrade, TrackRecordClaims } from "./opaque-store";

const MAX_TRADES = 16;
const PNL_OFFSET = BigInt(1000000);
const ZERO = BigInt(0);
const DEFAULT_SECRET = BigInt("9876543210123456789");
const ASSET_ID_MAP: Record<string, number> = {
  tNVDA: 1,
  tAAPL: 2,
  tTSLA: 3,
  tSPY: 4,
};
// Restricted tickers map to bits 5..8 => 0b111100000 = 480
export const RESTRICTED_BITMASK = (1 << 5) | (1 << 6) | (1 << 7) | (1 << 8);

export interface RealGroth16Result {
  proof: {
    protocol: "groth16";
    curve: "bn128";
    pi_a: [string, string];
    pi_b: [[string, string], [string, string]];
    pi_c: [string, string];
  };
  publicSignals: string[];
  portfolioCommitment: string;
  provingMs: number;
  verifiedLocally: boolean;
}

export async function proveTrackRecordInBrowser(params: {
  trades: PrivateTrade[];
  startingEquity: number;
  claims: TrackRecordClaims;
  traderSecret?: bigint;
}): Promise<RealGroth16Result> {
  const t0 = performance.now();

  const [snarkjs, { buildPoseidon }] = await Promise.all([
    import("snarkjs"),
    import("circomlibjs"),
  ]);

  const poseidon = await buildPoseidon();
  const F = poseidon.F;
  const traderSecret = params.traderSecret ?? DEFAULT_SECRET;
  const startingEquity = BigInt(Math.round(params.startingEquity));

  const assetIds: string[] = [];
  const pnlShift: string[] = [];
  const maxWeightBps: string[] = [];

  let acc = poseidon([traderSecret, startingEquity]);
  for (let i = 0; i < MAX_TRADES; i++) {
    const trade = params.trades[i];
    const assetId = trade ? BigInt(ASSET_ID_MAP[trade.symbol] ?? 1) : ZERO;
    const shifted = trade ? BigInt(Math.round(trade.pnlUsd)) + PNL_OFFSET : PNL_OFFSET;
    const weight = trade ? BigInt(Math.round(trade.maxWeightBps)) : ZERO;

    acc = poseidon([acc, assetId, shifted, weight]);

    assetIds.push(assetId.toString());
    pnlShift.push(shifted.toString());
    maxWeightBps.push(weight.toString());
  }

  const portfolioCommitment = F.toObject(acc).toString();

  const minReturnBps = params.claims.proveReturn
    ? Math.max(0, Math.round(params.claims.minReturnPct * 100))
    : 0;
  const maxConcentrationBps = params.claims.proveConcentration
    ? Math.min(10000, Math.round(params.claims.maxConcentrationPct * 100))
    : 10000;
  const restrictedAssetBitmask = params.claims.proveCleanBook
    ? RESTRICTED_BITMASK
    : 0;

  const input = {
    portfolioCommitment,
    minReturnBps: String(minReturnBps),
    maxConcentrationBps: String(maxConcentrationBps),
    restrictedAssetBitmask: String(restrictedAssetBitmask),
    traderSecret: traderSecret.toString(),
    startingEquity: startingEquity.toString(),
    assetIds,
    pnlShift,
    maxWeightBps,
  };

  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    input,
    "/zk/TrackRecord.wasm",
    "/zk/TrackRecord_final.zkey"
  );

  const vkeyRes = await fetch("/zk/TrackRecord_vkey.json");
  const vkey = await vkeyRes.json();
  const verifiedLocally = await snarkjs.groth16.verify(vkey, publicSignals, proof);

  const provingMs = Math.round(performance.now() - t0);

  return {
    proof: {
      protocol: "groth16",
      curve: "bn128",
      pi_a: [proof.pi_a[0], proof.pi_a[1]],
      pi_b: [
        [proof.pi_b[0][0], proof.pi_b[0][1]],
        [proof.pi_b[1][0], proof.pi_b[1][1]],
      ],
      pi_c: [proof.pi_c[0], proof.pi_c[1]],
    },
    publicSignals: publicSignals.map(String),
    portfolioCommitment,
    provingMs,
    verifiedLocally,
  };
}

export async function verifyTrackRecordInBrowser(
  proof: RealGroth16Result["proof"],
  publicSignals: string[]
): Promise<boolean> {
  const snarkjs = await import("snarkjs");
  const vkeyRes = await fetch("/zk/TrackRecord_vkey.json");
  const vkey = await vkeyRes.json();

  const fullProof = {
    ...proof,
    pi_a: [...proof.pi_a, "1"],
    pi_b: [...proof.pi_b, ["1", "0"]],
    pi_c: [...proof.pi_c, "1"],
  };

  return snarkjs.groth16.verify(vkey, publicSignals, fullProof);
}
