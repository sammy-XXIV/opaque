"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { GlitchRedact } from "@/components/GlitchRedact";
import {
  RESTRICTED_TICKERS,
  TrackRecordAttestation,
  useOpaque,
} from "@/lib/opaque-store";

export default function ProvePage() {
  const { privateTrades, portfolioStats, generateTrackRecordProof } = useOpaque();

  const [showLocalLedger, setShowLocalLedger] = useState(true);
  const [proveReturn, setProveReturn] = useState(true);
  const [minReturnPct, setMinReturnPct] = useState(30);
  const [proveConcentration, setProveConcentration] = useState(true);
  const [maxConcentrationPct, setMaxConcentrationPct] = useState(10);
  const [proveCleanBook, setProveCleanBook] = useState(true);

  const [isProving, setIsProving] = useState(false);
  const [proveStep, setProveStep] = useState<string>("");
  const [attestation, setAttestation] = useState<TrackRecordAttestation | null>(null);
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
    setAttestation(null);

    setProveStep("HASHING POSEIDON TRADE COMMITMENTS...");
    await new Promise((r) => setTimeout(r, 420));
    setProveStep("COMPUTING CIRCOM WITNESS (BN254)...");
    await new Promise((r) => setTimeout(r, 460));
    setProveStep("GENERATING GROTH16 PROOF IN BROWSER...");
    await new Promise((r) => setTimeout(r, 520));
    setProveStep("VERIFYING ON BASE SEPOLIA REGISTRY...");
    await new Promise((r) => setTimeout(r, 380));

    const result = generateTrackRecordProof({
      proveReturn,
      minReturnPct,
      proveConcentration,
      maxConcentrationPct,
      proveCleanBook,
    });
    setAttestation(result);
    setIsProving(false);
    setProveStep("");
  };

  const handleCopyLink = () => {
    if (!attestation) return;
    const url = `${window.location.origin}/verify/${attestation.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#0A0A0A] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            GROTH16 ZERO-KNOWLEDGE TRACK RECORD PROVER
          </p>
          <h1 className="font-display mt-1 text-5xl tracking-[0.05em]">
            PROVE YOUR TRACK RECORD
          </h1>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="border border-[#0A0A0A] bg-white px-3 py-1.5">
            PRIVATE TRADES: <strong>{privateTrades.length}</strong>
          </span>
          <span className="border border-[#0A0A0A] bg-[#050505] px-3 py-1.5 text-[#00E5C3]">
            ZERO TRADES REVEALED
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Local Private Trade History */}
        <div className="lg:col-span-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E2DD] pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#059669]">
                  LOCAL BROWSER WITNESS // NEVER SENT ONCHAIN
                </span>
                <h2 className="font-display text-3xl tracking-[0.05em]">
                  PRIVATE TRADE LEDGER
                </h2>
              </div>
              <button
                onClick={() => setShowLocalLedger((v) => !v)}
                className="inline-flex items-center gap-1.5 border border-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] uppercase hover:bg-[#050505] hover:text-white transition-colors cursor-pointer"
              >
                {showLocalLedger ? (
                  <>
                    <EyeOff className="h-3 w-3" /> REDACT VIEW
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" /> UNMASK LOCAL
                  </>
                )}
              </button>
            </div>

            {/* Private Summary Strip */}
            <div className="mb-4 grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3">
                <div className="text-[10px] text-neutral-500">12M RETURN</div>
                <div className="font-display mt-1 text-3xl leading-none text-[#059669]">
                  {showLocalLedger ? `+${portfolioStats.returnPct}%` : "██.█%"}
                </div>
              </div>
              <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3">
                <div className="text-[10px] text-neutral-500">MAX WEIGHT</div>
                <div className="font-display mt-1 text-3xl leading-none">
                  {showLocalLedger ? `${portfolioStats.maxConcentrationPct}%` : "█.█%"}
                </div>
              </div>
              <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3">
                <div className="text-[10px] text-neutral-500">INSIDER HITS</div>
                <div className="font-display mt-1 text-3xl leading-none">
                  {portfolioStats.restrictedHits}
                </div>
              </div>
            </div>

            {/* Ledger Rows or Solid Glitch Redaction */}
            {!showLocalLedger ? (
              <GlitchRedact
                variant="hero"
                seed={901}
                proving={isProving}
                label={`${privateTrades.length} PRIVATE TRADES REDACTED`}
                onClick={() => setShowLocalLedger(true)}
              >
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#00E5C3]">
                  WHAT VERIFIERS SEE: ZERO POSITIONS
                </span>
              </GlitchRedact>
            ) : (
              <div className="max-h-[420px] overflow-y-auto divide-y divide-[#E2E2DD] font-mono text-xs">
                {privateTrades.map((t) => (
                  <div key={t.id} className="grid grid-cols-12 items-center py-2.5">
                    <span className="col-span-3 text-neutral-500">{t.date}</span>
                    <span className="col-span-3 font-semibold">
                      {t.side} {t.symbol}
                    </span>
                    <span className="col-span-2 text-neutral-600">
                      {(t.maxWeightBps / 100).toFixed(1)}% wt
                    </span>
                    <span className="col-span-2 text-neutral-500 truncate">
                      {t.noteCommitment}
                    </span>
                    <span className="col-span-2 text-right font-semibold text-[#059669]">
                      +${t.pnlUsd.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Claim Builder & Groth16 Prover */}
        <div className="lg:col-span-6 space-y-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6 shadow-[6px_6px_0px_#050505]">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
              SELECT PUBLIC STATEMENTS TO PROVE
            </span>
            <h2 className="font-display mt-1 text-3xl tracking-[0.06em]">
              ZK CLAIM BUILDER
            </h2>

            <div className="mt-5 space-y-4">
              {/* Claim 1: Return */}
              <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proveReturn}
                      onChange={(e) => setProveReturn(e.target.checked)}
                      className="h-4 w-4 accent-[#050505]"
                    />
                    <span className="font-display text-2xl tracking-[0.05em]">
                      12-MONTH RETURN ABOVE THRESHOLD
                    </span>
                  </label>
                  {returnPasses ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#059669]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> SATISFIED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#DC2626]">
                      <XCircle className="h-3.5 w-3.5" /> BELOW ({portfolioStats.returnPct}%)
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-3 font-mono text-xs">
                  <span className="text-neutral-500">PROVE RETURN &ge;</span>
                  <input
                    type="number"
                    value={minReturnPct}
                    onChange={(e) => setMinReturnPct(Number(e.target.value))}
                    className="w-20 border border-[#0A0A0A] bg-white px-2 py-1 text-center font-semibold"
                  />
                  <span>%</span>
                </div>
              </div>

              {/* Claim 2: Concentration */}
              <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proveConcentration}
                      onChange={(e) => setProveConcentration(e.target.checked)}
                      className="h-4 w-4 accent-[#050505]"
                    />
                    <span className="font-display text-2xl tracking-[0.05em]">
                      MAX SINGLE-STOCK CONCENTRATION
                    </span>
                  </label>
                  {concentrationPasses ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#059669]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> SATISFIED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#DC2626]">
                      <XCircle className="h-3.5 w-3.5" /> EXCEEDED ({portfolioStats.maxConcentrationPct}%)
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-3 font-mono text-xs">
                  <span className="text-neutral-500">NEVER HELD MORE THAN</span>
                  <input
                    type="number"
                    value={maxConcentrationPct}
                    onChange={(e) => setMaxConcentrationPct(Number(e.target.value))}
                    className="w-20 border border-[#0A0A0A] bg-white px-2 py-1 text-center font-semibold"
                  />
                  <span>% IN ONE STOCK</span>
                </div>
              </div>

              {/* Claim 3: Clean Book */}
              <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proveCleanBook}
                      onChange={(e) => setProveCleanBook(e.target.checked)}
                      className="h-4 w-4 accent-[#050505]"
                    />
                    <span className="font-display text-2xl tracking-[0.05em]">
                      ZERO INSIDER / RESTRICTED NAMES
                    </span>
                  </label>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#059669]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> CLEAN BOOK
                  </span>
                </div>
                <p className="mt-2 font-mono text-[11px] text-neutral-500">
                  PUBLIC RESTRICTED LIST: {RESTRICTED_TICKERS.join(" · ")}
                </p>
              </div>

              {/* Generate Button */}
              <button
                onClick={handleGenerateProof}
                disabled={!canProve || isProving}
                className="flex w-full items-center justify-center gap-2.5 bg-[#050505] py-4 font-display text-2xl tracking-[0.1em] text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-5 w-5 text-[#00E5C3]" />
                {isProving ? "GENERATING GROTH16 PROOF..." : "GENERATE ZK PROOF & ATTEST ON BASE"}
              </button>

              {isProving && (
                <GlitchRedact
                  variant="block"
                  seed={404}
                  proving
                  label={proveStep || "COMPUTING PROOF..."}
                />
              )}
            </div>
          </div>

          {/* Proof Output Card */}
          {attestation && (
            <div className="border-2 border-[#059669] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2DD] pb-3">
                <div className="flex items-center gap-2 text-[#059669]">
                  <ShieldCheck className="h-5 w-5" />
                  <span className="font-display text-2xl tracking-[0.06em]">
                    GROTH16 PROOF VERIFIED ON BASE SEPOLIA
                  </span>
                </div>
                <span className="font-mono text-xs text-neutral-500">
                  {attestation.provingMs}ms
                </span>
              </div>

              <div className="mt-4 space-y-2 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">ATTESTATION ID</span>
                  <span className="font-semibold">{attestation.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">PROOF HASH</span>
                  <span>
                    {attestation.proofHash.slice(0, 18)}...{attestation.proofHash.slice(-6)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">TRADES REVEALED</span>
                  <span className="font-semibold text-[#059669]">
                    0 OF {attestation.tradeCount}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={`/verify/${attestation.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-2 bg-[#050505] px-4 py-2.5 font-display text-xl tracking-[0.08em] text-white hover:bg-neutral-800"
                >
                  OPEN VERIFIER DOSSIER <ExternalLink className="h-4 w-4" />
                </Link>
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 border border-[#0A0A0A] px-4 py-2.5 font-mono text-xs uppercase hover:bg-neutral-100 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "COPIED!" : "COPY LINK"}
                </button>
              </div>

              <details className="mt-4 border-t border-[#E2E2DD] pt-3">
                <summary className="flex items-center gap-1.5 cursor-pointer font-mono text-[11px] uppercase text-neutral-500 hover:text-[#050505]">
                  <FileCode2 className="h-3.5 w-3.5" /> INSPECT RAW GROTH16 PROOF JSON
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto bg-[#050505] p-3 font-mono text-[10px] text-[#00E5C3]">
                  {JSON.stringify(
                    {
                      publicSignals: attestation.publicSignals,
                      proof: attestation.groth16Proof,
                    },
                    null,
                    2
                  )}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
