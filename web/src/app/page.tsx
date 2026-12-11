"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Shield } from "lucide-react";
import { useState } from "react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { MARKET_ASSETS, useOpaque } from "@/lib/opaque-store";

export default function HomePage() {
  const [peekLocal, setPeekLocal] = useState(false);
  const { portfolioStats, epochId, sealedOrders } = useOpaque();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      {/* Editorial Hero */}
      <section className="grid grid-cols-1 gap-10 border-b border-[#0A0A0A] pb-14 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <div className="mb-5 inline-flex items-center gap-2 border border-[#0A0A0A] bg-white px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em]">
            <Lock className="h-3 w-3" />
            SEALED-BID BATCH EXCHANGE // BASE SEPOLIA
          </div>

          <h1 className="font-display text-6xl leading-[0.92] tracking-[0.03em] text-[#050505] sm:text-7xl lg:text-[5.5rem]">
            HIDE EVERY{" "}
            <GlitchRedact
              variant="inline"
              seed={17}
              label="TRADE"
              revealed={peekLocal}
              onClick={() => setPeekLocal((v) => !v)}
              className="mx-1"
            >
              <span className="border-b-4 border-[#059669] px-1">TRADE</span>
            </GlitchRedact>
            .<br />
            PROVE EVERY{" "}
            <span className="underline decoration-[#050505] decoration-4 underline-offset-4">
              EDGE
            </span>
            .
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-700 sm:text-lg">
            A private trading venue for tokenized stocks where balances sit in
            shielded notes, orders clear on encrypted{" "}
            <span className="font-mono text-sm font-semibold text-[#050505]">
              euint256
            </span>{" "}
            state with zero reveals, and your track record is provable in Zero
            Knowledge without exposing a single position.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/trade"
              className="group inline-flex items-center gap-3 bg-[#050505] px-7 py-3.5 font-display text-2xl tracking-[0.1em] text-white transition-all hover:bg-neutral-800"
            >
              ENTER SEALED TERMINAL
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/prove"
              className="inline-flex items-center gap-3 border-2 border-[#0A0A0A] bg-white px-7 py-3 font-display text-2xl tracking-[0.1em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
            >
              PROVE TRACK RECORD
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 font-mono text-xs text-neutral-600">
            <div>
              <span className="text-neutral-400">ACTIVE EPOCH // </span>
              <span className="font-semibold text-[#050505]">
                BATCH #{String(epochId).padStart(3, "0")}
              </span>
            </div>
            <div>
              <span className="text-neutral-400">SEALED ORDERS // </span>
              <span className="font-semibold text-[#050505]">
                {sealedOrders.length} CIPHERTEXTS
              </span>
            </div>
            <div>
              <span className="text-neutral-400">ORDERBOOK LEAKS // </span>
              <span className="font-semibold text-[#059669]">0.00%</span>
            </div>
          </div>
        </div>

        {/* Right: Signature Glitch-Redacted Dossier Preview */}
        <div className="lg:col-span-5">
          <div className="border-2 border-[#0A0A0A] bg-white p-6 shadow-[8px_8px_0px_#050505]">
            <div className="flex items-center justify-between border-b border-[#E2E2DD] pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                  LIVE CRYPTOGRAPHIC OUTPUT
                </p>
                <p className="font-display text-2xl tracking-[0.06em]">
                  ALPHA HIDDEN. CREDIBILITY PUBLIC.
                </p>
              </div>
              <button
                onClick={() => setPeekLocal((v) => !v)}
                className="inline-flex items-center gap-1.5 border border-[#0A0A0A] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider hover:bg-[#050505] hover:text-white transition-colors cursor-pointer"
              >
                {peekLocal ? (
                  <>
                    <EyeOff className="h-3 w-3" /> REDACT
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" /> LOCAL PEEK
                  </>
                )}
              </button>
            </div>

            {/* Monumental glitch redaction monolith */}
            <div className="my-5">
              <GlitchRedact
                variant="hero"
                seed={77}
                revealed={peekLocal}
                label="9 SETTLED TRADES // REDACTED IN ZK"
                onClick={() => setPeekLocal((v) => !v)}
              >
                {peekLocal ? (
                  <div className="w-full border border-[#0A0A0A] bg-[#FAFAFA] p-4 font-mono text-xs text-[#050505]">
                    <div className="mb-2 flex justify-between text-[10px] text-neutral-500">
                      <span>LOCAL BROWSER ONLY</span>
                      <span>NEVER SENT ONCHAIN</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <span>BUY tNVDA @ $108.40 → $124.20</span>
                        <span className="text-[#059669]">+$2,697</span>
                      </div>
                      <div className="flex justify-between">
                        <span>BUY tAAPL @ $204.10 → $219.80</span>
                        <span className="text-[#059669]">+$1,246</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SELL tTSLA @ $312.50 → $284.00</span>
                        <span className="text-[#059669]">+$1,350</span>
                      </div>
                      <div className="flex justify-between text-neutral-500">
                        <span>+ 6 MORE PRIVATE FILLS</span>
                        <span>MAX WEIGHT 9.4%</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="font-mono text-[10px] tracking-[0.22em] text-[#00E5C3]">
                    CLICK TO DECRYPT LOCAL VIEW
                  </span>
                )}
              </GlitchRedact>
            </div>

            {/* Public Proven Claims */}
            <div className="space-y-2 border-t border-[#E2E2DD] pt-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                GROTH16 PUBLIC ATTESTATION (BASE SEPOLIA)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-2.5">
                  <div className="flex items-center gap-1 font-mono text-[10px] text-[#059669]">
                    <CheckCircle2 className="h-3 w-3" /> VERIFIED
                  </div>
                  <div className="font-display mt-1 text-2xl leading-none">
                    12M &ge; 30%
                  </div>
                  <div className="font-mono text-[10px] text-neutral-500">
                    ACTUAL: {peekLocal ? `+${portfolioStats.returnPct}%` : "HIDDEN"}
                  </div>
                </div>
                <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-2.5">
                  <div className="flex items-center gap-1 font-mono text-[10px] text-[#059669]">
                    <CheckCircle2 className="h-3 w-3" /> VERIFIED
                  </div>
                  <div className="font-display mt-1 text-2xl leading-none">
                    MAX &le; 10%
                  </div>
                  <div className="font-mono text-[10px] text-neutral-500">
                    CONCENTRATION
                  </div>
                </div>
                <div className="border border-[#0A0A0A] bg-[#FAFAFA] p-2.5">
                  <div className="flex items-center gap-1 font-mono text-[10px] text-[#059669]">
                    <CheckCircle2 className="h-3 w-3" /> VERIFIED
                  </div>
                  <div className="font-display mt-1 text-2xl leading-none">
                    CLEAN BOOK
                  </div>
                  <div className="font-mono text-[10px] text-neutral-500">
                    0 INSIDER NAMES
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Tokenized Equities Strip */}
      <section className="py-10 border-b border-[#0A0A0A]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-3xl tracking-[0.06em]">
            SEALED EQUITY MARKETS ON BASE
          </h2>
          <Link
            href="/trade"
            className="font-mono text-xs uppercase tracking-wider underline underline-offset-4"
          >
            OPEN TERMINAL &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MARKET_ASSETS.map((asset, i) => (
            <Link
              key={asset.symbol}
              href={`/trade?asset=${asset.symbol}`}
              className="group border border-[#0A0A0A] bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#050505]"
            >
              <div className="flex items-baseline justify-between">
                <span className="font-display text-3xl tracking-[0.06em] group-hover:underline">
                  {asset.symbol}
                </span>
                <span
                  className={`font-mono text-xs font-semibold ${
                    asset.change24h >= 0 ? "text-[#059669]" : "text-[#DC2626]"
                  }`}
                >
                  {asset.change24h >= 0 ? "+" : ""}
                  {asset.change24h}%
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">{asset.name}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#E2E2DD] pt-3">
                <span className="font-mono text-lg font-semibold">
                  ${asset.refPrice.toFixed(2)}
                </span>
                <GlitchRedact
                  variant="inline"
                  seed={200 + i * 13}
                  label="SEALED DEPTH"
                  className="scale-90 origin-right"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3 Pillars */}
      <section className="grid grid-cols-1 gap-6 pt-12 md:grid-cols-3">
        {[
          {
            num: "01",
            title: "SHIELDED NOTES",
            body: "Deposit USDC or tokenized stocks into Poseidon commitment notes and encrypted euint256 balances. Zero public position sizes.",
            href: "/vault",
            cta: "OPEN VAULT",
          },
          {
            num: "02",
            title: "ZERO-REVEAL BATCHES",
            body: "Orders encrypt directly to Inco Lightning on Base Sepolia. Matching executes on ciphertexts—no front-running, no copy-trading.",
            href: "/trade",
            cta: "TRADE SEALED",
          },
          {
            num: "03",
            title: "PROVABLE TRACK RECORD",
            body: "Generate a Groth16 proof over your private trade history to prove return, risk limits, and compliance to allocators.",
            href: "/prove",
            cta: "GENERATE PROOF",
          },
        ].map((item) => (
          <div
            key={item.num}
            className="flex flex-col justify-between border border-[#0A0A0A] bg-white p-6"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-xs text-neutral-400">
                <span>PROTOCOL // {item.num}</span>
                <Shield className="h-4 w-4 text-[#050505]" />
              </div>
              <h3 className="font-display mt-3 text-3xl tracking-[0.06em]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                {item.body}
              </p>
            </div>
            <Link
              href={item.href}
              className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#050505] hover:underline"
            >
              {item.cta} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
