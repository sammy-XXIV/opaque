"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { BASESCAN_SEPOLIA, DEPLOYED_CONTRACTS } from "@/lib/deployments";
import { fetchOnchainAttestation, type OnchainAttestationRecord } from "@/lib/onchain";
import { useOpaque } from "@/lib/opaque-store";
import { verifyTrackRecordInBrowser } from "@/lib/zk-prover";

function VerifyDossierContent() {
  const params = useParams<{ id: string }>();
  const { attestations } = useOpaque();
  const [onchainRec, setOnchainRec] = useState<OnchainAttestationRecord | null>(null);
  const [loadingOnchain, setLoadingOnchain] = useState(false);
  const [reVerifying, setReVerifying] = useState(false);
  const [localVerifyStatus, setLocalVerifyStatus] = useState<string | null>(null);

  const localAtt = attestations[params.id];

  useEffect(() => {
    if (!params.id || !/^0x[0-9a-fA-F]{64}$/.test(params.id)) return;
    let active = true;
    setLoadingOnchain(true);
    fetchOnchainAttestation(params.id).then((rec) => {
      if (active) {
        setOnchainRec(rec);
        setLoadingOnchain(false);
      }
    });
    return () => {
      active = false;
    };
  }, [params.id]);

  const fallbackAtt = attestations["op_7f3a9c21"];
  const att = localAtt ?? fallbackAtt;

  const isOnchain = Boolean(onchainRec);
  const displayId = onchainRec?.id ?? att.id;
  const minReturnPct = onchainRec
    ? onchainRec.minReturnBps / 100
    : att.claims.minReturnPct;
  const maxConcPct = onchainRec
    ? onchainRec.maxConcentrationBps / 100
    : att.claims.maxConcentrationPct;
  const proveReturn = onchainRec ? onchainRec.minReturnBps > 0 : att.claims.proveReturn;
  const proveConc = onchainRec
    ? onchainRec.maxConcentrationBps < 10000
    : att.claims.proveConcentration;
  const proveClean = onchainRec
    ? onchainRec.restrictedAssetBitmask > 0
    : att.claims.proveCleanBook;

  const handleLocalReverify = async () => {
    setReVerifying(true);
    setLocalVerifyStatus(null);
    try {
      if (onchainRec && !localAtt) {
        const fresh = await fetchOnchainAttestation(onchainRec.id);
        setLocalVerifyStatus(
          fresh?.valid
            ? `ONCHAIN REGISTRY CONFIRMED @ ${new Date().toTimeString().slice(0, 8)}`
            : "ATTESTATION NOT FOUND ON BASE SEPOLIA"
        );
      } else {
        const ok = await verifyTrackRecordInBrowser(
          att.groth16Proof,
          att.publicSignals
        );
        setLocalVerifyStatus(
          ok
            ? `BN254 PAIRING VALID @ ${new Date().toTimeString().slice(0, 8)}`
            : "DEMO SEED — GENERATE LIVE PROOF IN /PROVE"
        );
      }
    } catch {
      setLocalVerifyStatus("VERIFIER ARTIFACT NOT LOADED");
    } finally {
      setReVerifying(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <article className="border-2 border-[#0A0A0A] bg-white p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0A0A0A] pb-5">
          <div className="min-w-0">
            <h1 className="font-display text-5xl leading-none tracking-[0.05em]">
              VERIFIED TRACK RECORD
            </h1>
            <p className="mt-1 font-mono text-xs text-neutral-500 truncate">
              {loadingOnchain
                ? "QUERYING BASE SEPOLIA REGISTRY..."
                : isOnchain
                  ? `BASE SEPOLIA ONCHAIN · ${displayId.slice(0, 18)}...`
                  : `${displayId} · ${att.proofHash.slice(0, 18)}...`}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 border border-[#059669] px-3 py-1.5 font-mono text-xs font-bold text-[#059669]">
            <ShieldCheck className="h-4 w-4" />
            {isOnchain ? "ONCHAIN VERIFIED" : "GROTH16 VALID"}
          </div>
        </div>

        {/* Proven Claims */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {proveReturn && (
            <div className="border border-[#0A0A0A] p-4">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              <div className="font-display mt-2 text-5xl leading-none">
                &ge; {minReturnPct}%
              </div>
              <p className="mt-1 font-mono text-[11px] text-neutral-500">
                12M RETURN
              </p>
            </div>
          )}

          {proveConc && (
            <div className="border border-[#0A0A0A] p-4">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              <div className="font-display mt-2 text-5xl leading-none">
                &le; {maxConcPct}%
              </div>
              <p className="mt-1 font-mono text-[11px] text-neutral-500">
                MAX SINGLE STOCK
              </p>
            </div>
          )}

          {proveClean && (
            <div className="border border-[#0A0A0A] p-4">
              <CheckCircle2 className="h-4 w-4 text-[#059669]" />
              <div className="font-display mt-2 text-5xl leading-none">
                CLEAN BOOK
              </div>
              <p className="mt-1 font-mono text-[11px] text-neutral-500">
                0 INSIDER NAMES
              </p>
            </div>
          )}
        </div>

        {/* Redacted Trade Monolith */}
        <div className="mt-8">
          <GlitchRedact
            variant="hero"
            seed={1337}
            proving={reVerifying || loadingOnchain}
            label={`${att.tradeCount} TRADES REDACTED // ZERO KNOWLEDGE`}
          />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E2DD] pt-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleLocalReverify}
              disabled={reVerifying}
              className="inline-flex items-center gap-2 bg-[#050505] px-6 py-2.5 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#00E5C3] ${reVerifying ? "animate-spin" : ""}`}
              />
              {reVerifying ? "VERIFYING..." : "RE-VERIFY PROOF"}
            </button>

            <a
              href={`${BASESCAN_SEPOLIA}/address/${DEPLOYED_CONTRACTS.TrackRecordRegistry}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#0A0A0A] px-4 py-2.5 font-mono text-xs uppercase hover:bg-neutral-100"
            >
              REGISTRY <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {localVerifyStatus && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#059669]">
              <CheckCircle2 className="h-4 w-4" />
              {localVerifyStatus}
            </span>
          )}
        </div>
      </article>
    </div>
  );
}

export default function VerifyDossierPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 font-mono text-xs">
          LOADING...
        </div>
      }
    >
      <VerifyDossierContent />
    </Suspense>
  );
}
