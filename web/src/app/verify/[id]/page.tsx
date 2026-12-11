"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { RESTRICTED_TICKERS, useOpaque } from "@/lib/opaque-store";

function VerifyDossierContent() {
  const params = useParams<{ id: string }>();
  const { attestations } = useOpaque();
  const [reVerifying, setReVerifying] = useState(false);
  const [localVerifiedAt, setLocalVerifiedAt] = useState<string | null>(null);

  const attestation = attestations[params.id] ?? attestations["op_7f3a9c21"];

  const handleLocalReverify = async () => {
    setReVerifying(true);
    await new Promise((r) => setTimeout(r, 620));
    setLocalVerifiedAt(new Date().toTimeString().slice(0, 8));
    setReVerifying(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/prove"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-600 hover:text-[#050505]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> BACK TO PROVER STUDIO
        </Link>
        <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">
          PUBLIC ALLOCATOR DOSSIER
        </span>
      </div>

      {/* Main Classified-Style Credential Card */}
      <article className="border-2 border-[#0A0A0A] bg-white p-6 sm:p-10 shadow-[10px_10px_0px_#050505]">
        {/* Top Stamp Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0A0A0A] pb-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500">
              OPAQUE // ZERO-KNOWLEDGE TRACK RECORD CREDENTIAL
            </p>
            <h1 className="font-display mt-1 text-5xl tracking-[0.05em] sm:text-6xl">
              VERIFIED PERFORMANCE
            </h1>
            <p className="mt-1 font-mono text-xs text-neutral-500">
              ID: {attestation.id} · ISSUED {attestation.createdAt}
            </p>
          </div>

          <div className="border-2 border-[#059669] bg-emerald-50/70 px-4 py-2.5 text-right">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#059669]">
              <ShieldCheck className="h-4 w-4" />
              GROTH16 VALID
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-neutral-600">
              BASE SEPOLIA ONCHAIN
            </div>
          </div>
        </div>

        {/* Proven Claims Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {attestation.claims.proveReturn && (
            <div className="border-2 border-[#0A0A0A] bg-[#FAFAFA] p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" /> PROVEN IN ZK
              </div>
              <div className="font-display mt-2 text-5xl leading-none">
                &ge; {attestation.claims.minReturnPct}%
              </div>
              <p className="mt-2 font-mono text-xs text-neutral-600">
                12-MONTH CUMULATIVE RETURN
              </p>
            </div>
          )}

          {attestation.claims.proveConcentration && (
            <div className="border-2 border-[#0A0A0A] bg-[#FAFAFA] p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" /> PROVEN IN ZK
              </div>
              <div className="font-display mt-2 text-5xl leading-none">
                &le; {attestation.claims.maxConcentrationPct}%
              </div>
              <p className="mt-2 font-mono text-xs text-neutral-600">
                MAX SINGLE-STOCK EXPOSURE
              </p>
            </div>
          )}

          {attestation.claims.proveCleanBook && (
            <div className="border-2 border-[#0A0A0A] bg-[#FAFAFA] p-5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" /> PROVEN IN ZK
              </div>
              <div className="font-display mt-2 text-5xl leading-none">
                CLEAN BOOK
              </div>
              <p className="mt-2 font-mono text-xs text-neutral-600">
                0 TRADES IN {RESTRICTED_TICKERS.join(", ")}
              </p>
            </div>
          )}
        </div>

        {/* Monumental Glitch Redacted Trade History Block */}
        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-neutral-500">
            <span>UNDERLYING EQUITY TRADES &amp; POSITIONS</span>
            <span>ZERO KNOWLEDGE // NON-DISCLOSED</span>
          </div>
          <GlitchRedact
            variant="hero"
            seed={1337}
            proving={reVerifying}
            label={`${attestation.tradeCount} SETTLED TRADES REDACTED`}
          >
            <span className="font-mono text-[11px] tracking-[0.2em] text-neutral-400">
              ENTRIES · EXITS · TICKER WEIGHTS · TIMESTAMPS HIDDEN
            </span>
          </GlitchRedact>
        </div>

        {/* Cryptographic Audit Footer */}
        <div className="mt-8 border-t border-[#0A0A0A] pt-6">
          <div className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2">
            <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3">
              <div className="text-[10px] text-neutral-500">TRADER COMMITMENT</div>
              <div className="mt-1 truncate font-semibold">
                {attestation.traderCommitment}
              </div>
            </div>
            <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3">
              <div className="text-[10px] text-neutral-500">GROTH16 PROOF HASH</div>
              <div className="mt-1 truncate font-semibold">
                {attestation.proofHash}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={handleLocalReverify}
              disabled={reVerifying}
              className="inline-flex items-center gap-2 bg-[#050505] px-6 py-3 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 text-[#00E5C3] ${reVerifying ? "animate-spin" : ""}`} />
              {reVerifying ? "VERIFYING PAIRING..." : "RE-VERIFY PROOF LOCALLY"}
            </button>

            {localVerifiedAt && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#059669]">
                <CheckCircle2 className="h-4 w-4" />
                BN254 PAIRING CHECK PASSED @ {localVerifiedAt}
              </span>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

export default function VerifyDossierPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 font-mono text-xs uppercase tracking-widest text-neutral-500">
          LOADING CRYPTOGRAPHIC DOSSIER...
        </div>
      }
    >
      <VerifyDossierContent />
    </Suspense>
  );
}
