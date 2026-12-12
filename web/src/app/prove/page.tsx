"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Copy, ExternalLink, Eye, EyeOff, XCircle } from "lucide-react";
import type { Address } from "viem";
import { GlitchRedact } from "@/components/GlitchRedact";
import { BASESCAN_SEPOLIA } from "@/lib/deployments";
import { onchainSubmitTrackRecordProof } from "@/lib/onchain";
import {
  RESTRICTED_TICKERS,
  TrackRecordAttestation,
  useOpaque,
} from "@/lib/opaque-store";
import { proveTrackRecordInBrowser } from "@/lib/zk-prover";

export default function ProvePage() {
  const { isLiveWallet, walletAddress, privateTrades, portfolioStats, generateTrackRecordProof } =
    useOpaque();

  const [showLocalLedger, setShowLocalLedger] = useState(false);
  const [proveReturn, setProveReturn] = useState(true);
  const [minReturnPct, setMinReturnPct] = useState(30);
  const [proveConcentration, setProveConcentration] = useState(true);
  const [maxConcentrationPct, setMaxConcentrationPct] = useState(10);
  const [proveCleanBook, setProveCleanBook] = useState(true);

  const [isProving, setIsProving] = useState(false);
  const [proveError, setProveError] = useState<string | null>(null);
  const [attestation, setAttestation] = useState<TrackRecordAttestation | null>(null);
  const [onchainTxHash, setOnchainTxHash] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const returnPasses = portfolioStats.returnPct >= minReturnPct;
  const concentrationPasses = portfolioStats.maxConcentrationPct <= maxConcentrationPct;
  const cleanBookPasses = portfolioStats.restrictedHits === 0;

  const canProve =
    (proveReturn || proveConcentration || proveCleanBook) &&
    (!proveReturn || returnPasses) &&
    (!proveConcentration || concentrationPasses) &&
    (!proveCleanBook || cleanBookPasses);

  const handleGenerateProof = async () => {
    if (!canProve) return;
    setIsProving(true);
    setProveError(null);
    setAttestation(null);
    try {
      const claims = {
        proveReturn,
        minReturnPct,
        proveConcentration,
        maxConcentrationPct,
        proveCleanBook,
      };
      const real = await proveTrackRecordInBrowser({
        trades: privateTrades,
        startingEquity: portfolioStats.startingEquity,
        claims,
      });
      if (!real.verifiedLocally) {
        throw new Error("Groth16 local verification failed");
      }
      let onchainId: string | undefined;
      let txHash: string | undefined;
      if (isLiveWallet) {
        const res = await onchainSubmitTrackRecordProof(
          walletAddress as Address,
          real.proof,
          real.publicSignals
        );
        txHash = res.txHash;
        onchainId = res.attestationId ?? undefined;
        setOnchainTxHash(res.txHash);
      }
      const result = generateTrackRecordProof(claims, {
        id: onchainId,
        txHash,
        proof: real.proof,
        publicSignals: real.publicSignals,
        portfolioCommitment: real.portfolioCommitment,
        provingMs: real.provingMs,
      });
      setAttestation(result);
    } catch (err) {
      setProveError(
        err instanceof Error ? err.message : "Circuit constraint check failed"
      );
    } finally {
      setIsProving(false);
    }
  };

  const handleCopyLink = () => {
    if (!attestation) return;
    navigator.clipboard.writeText(`${window.location.origin}/verify/${attestation.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between border-b border-[#0A0A0A] pb-4">
        <h1 className="font-display text-5xl leading-none tracking-[0.05em]">
          PROVE TRACK RECORD
        </h1>
        <button
          onClick={() => setShowLocalLedger((v) => !v)}
          className="inline-flex items-center gap-1.5 border border-[#0A0A0A] px-3 py-1.5 font-mono text-xs uppercase hover:bg-[#050505] hover:text-white cursor-pointer"
        >
          {showLocalLedger ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showLocalLedger ? "REDACT TRADES" : "UNMASK TRADES"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Private Trades (Redacted by default) */}
        <div className="lg:col-span-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6">
            <div className="mb-4 flex items-center justify-between font-mono text-xs text-neutral-500">
              <span>LOCAL WITNESS ({privateTrades.length} TRADES)</span>
              <span>NEVER SENT ONCHAIN</span>
            </div>

            {!showLocalLedger ? (
              <GlitchRedact
                variant="hero"
                seed={901}
                proving={isProving}
                label={`${privateTrades.length} PRIVATE TRADES REDACTED`}
                onClick={() => setShowLocalLedger(true)}
              />
            ) : (
              <div className="divide-y divide-[#E2E2DD] font-mono text-xs">
                {privateTrades.map((t) => (
                  <div key={t.id} className="grid grid-cols-12 items-center py-2">
                    <span className="col-span-3 text-neutral-500">{t.date}</span>
                    <span className="col-span-4 font-semibold">
                      {t.side} {t.symbol}
                    </span>
                    <span className="col-span-2 text-neutral-500">
                      {(t.maxWeightBps / 100).toFixed(1)}%
                    </span>
                    <span className="col-span-3 text-right font-semibold text-[#059669]">
                      +${t.pnlUsd.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Claim Builder */}
        <div className="lg:col-span-6 space-y-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6 space-y-4">
            {/* Return */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#0A0A0A] p-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proveReturn}
                  onChange={(e) => setProveReturn(e.target.checked)}
                  className="h-4 w-4 accent-[#050505]"
                />
                <span className="font-display text-2xl tracking-[0.05em]">
                  12M RETURN &ge;
                </span>
                <input
                  type="number"
                  value={minReturnPct}
                  onChange={(e) => setMinReturnPct(Number(e.target.value))}
                  className="w-16 border border-[#0A0A0A] px-2 py-0.5 text-center font-mono text-sm font-semibold"
                />
                <span className="font-display text-2xl">%</span>
              </label>
              {returnPasses ? (
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              ) : (
                <XCircle className="h-4 w-4 text-[#DC2626]" />
              )}
            </div>

            {/* Concentration */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#0A0A0A] p-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proveConcentration}
                  onChange={(e) => setProveConcentration(e.target.checked)}
                  className="h-4 w-4 accent-[#050505]"
                />
                <span className="font-display text-2xl tracking-[0.05em]">
                  MAX SINGLE STOCK &le;
                </span>
                <input
                  type="number"
                  value={maxConcentrationPct}
                  onChange={(e) => setMaxConcentrationPct(Number(e.target.value))}
                  className="w-16 border border-[#0A0A0A] px-2 py-0.5 text-center font-mono text-sm font-semibold"
                />
                <span className="font-display text-2xl">%</span>
              </label>
              {concentrationPasses ? (
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              ) : (
                <XCircle className="h-4 w-4 text-[#DC2626]" />
              )}
            </div>

            {/* Clean Book */}
            <div className="flex items-center justify-between gap-2 border border-[#0A0A0A] p-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={proveCleanBook}
                  onChange={(e) => setProveCleanBook(e.target.checked)}
                  className="h-4 w-4 accent-[#050505]"
                />
                <span className="font-display text-2xl tracking-[0.05em]">
                  ZERO INSIDER NAMES
                </span>
              </label>
              <span className="font-mono text-[10px] text-neutral-500">
                {RESTRICTED_TICKERS.join(" · ")}
              </span>
            </div>

            <button
              onClick={handleGenerateProof}
              disabled={!canProve || isProving}
              className="w-full bg-[#050505] py-3.5 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
            >
              {isProving ? "GENERATING GROTH16 PROOF..." : "GENERATE ZK PROOF"}
            </button>

            {proveError && (
              <div className="border border-[#DC2626] bg-red-50 p-3 font-mono text-xs text-[#DC2626]">
                {proveError}
              </div>
            )}
          </div>

          {attestation && (
            <div className="border-2 border-[#059669] bg-white p-5">
              <div className="flex items-center justify-between font-mono text-xs text-[#059669]">
                <span className="font-semibold">
                  {onchainTxHash ? "ATTESTED ON BASE SEPOLIA" : "GROTH16 VERIFIED LOCALLY"}
                </span>
                <span>{attestation.provingMs}ms</span>
              </div>
              {onchainTxHash && (
                <a
                  href={`${BASESCAN_SEPOLIA}/tx/${onchainTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-[#050505] underline"
                >
                  VIEW BASE SEPOLIA TX <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <div className="mt-4 flex gap-3">
                <Link
                  href={`/verify/${attestation.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-2 bg-[#050505] px-4 py-2.5 font-display text-xl tracking-[0.08em] text-white hover:bg-neutral-800"
                >
                  OPEN VERIFIER <ExternalLink className="h-4 w-4" />
                </Link>
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 border border-[#0A0A0A] px-4 py-2.5 font-mono text-xs uppercase hover:bg-neutral-100 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "COPIED" : "COPY"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
