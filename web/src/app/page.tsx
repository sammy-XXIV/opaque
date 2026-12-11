"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { useOpaque } from "@/lib/opaque-store";

export default function HomePage() {
  const [peekLocal, setPeekLocal] = useState(false);
  const { portfolioStats } = useOpaque();

  return (
    <div className="bg-white text-[#050505]">
      {/* 1. HERO */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24 lg:pb-28">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500">
          PRIVATE TOKENIZED EQUITIES ON BASE
        </p>

        <h1 className="font-display mt-4 text-6xl leading-[0.88] tracking-[0.02em] sm:text-8xl lg:text-[7.25rem]">
          TRADE IN THE{" "}
          <GlitchRedact
            variant="inline"
            seed={17}
            label="DARK"
            revealed={peekLocal}
            onClick={() => setPeekLocal((v) => !v)}
            className="mx-1"
          >
            <span className="border-b-4 border-[#059669] px-1">DARK</span>
          </GlitchRedact>
          .<br />
          PROVE IN THE LIGHT.
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#0A0A0A] pt-8 lg:grid-cols-12 lg:items-end">
          <p className="lg:col-span-6 text-base leading-relaxed text-neutral-600 sm:text-lg">
            Opaque is a sealed-bid batch exchange for onchain stocks. Balances
            sit in shielded notes, orders clear on encrypted state with zero
            reveals, and only a settlement proof goes public.
          </p>

          <div className="lg:col-span-6 flex flex-wrap gap-3 lg:justify-end">
            <Link
              href="/trade"
              className="group inline-flex items-center gap-3 bg-[#050505] px-8 py-3.5 font-display text-2xl tracking-[0.1em] text-white transition-colors hover:bg-neutral-800"
            >
              LAUNCH TERMINAL
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/prove"
              className="inline-flex items-center gap-2 border-2 border-[#0A0A0A] bg-white px-7 py-3 font-display text-2xl tracking-[0.1em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
            >
              PROVE TRACK RECORD
            </Link>
          </div>
        </div>
      </section>

      {/* 2. THE TWIST — INTERACTIVE REDACTED -> PROVEN */}
      <section className="border-t-2 border-[#0A0A0A] bg-[#FAFAFA]">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500">
                THE TWIST // ZERO-KNOWLEDGE CREDIBILITY
              </p>
              <h2 className="font-display mt-2 text-5xl leading-none tracking-[0.03em] sm:text-6xl">
                ZERO TRADES LEAKED. 100% PROVABLE.
              </h2>
            </div>

            <button
              onClick={() => setPeekLocal((v) => !v)}
              className="inline-flex items-center gap-2 border border-[#0A0A0A] bg-white px-4 py-2 font-mono text-xs uppercase tracking-wider hover:bg-[#050505] hover:text-white transition-colors cursor-pointer"
            >
              {peekLocal ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> REDACT TRADES
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> PEEK PRIVATE LEDGER
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Left: Hidden Trades */}
            <div className="lg:col-span-6 flex flex-col justify-between border-2 border-[#0A0A0A] bg-white p-6">
              <div className="mb-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-neutral-500">
                <span>WHAT STAYS PRIVATE</span>
                <span>LOCAL WITNESS ONLY</span>
              </div>

              <div className="my-2 flex-1 flex items-center">
                <div className="w-full">
                  <GlitchRedact
                    variant="hero"
                    seed={77}
                    revealed={peekLocal}
                    label="9 EQUITY TRADES REDACTED"
                    onClick={() => setPeekLocal((v) => !v)}
                  >
                    {peekLocal ? (
                      <div className="w-full border border-[#0A0A0A] bg-[#FAFAFA] p-4 font-mono text-xs space-y-2">
                        <div className="flex justify-between">
                          <span>BUY tNVDA @ $108.40 → $124.20</span>
                          <span className="font-semibold text-[#059669]">+$2,697</span>
                        </div>
                        <div className="flex justify-between">
                          <span>BUY tAAPL @ $204.10 → $219.80</span>
                          <span className="font-semibold text-[#059669]">+$1,246</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SELL tTSLA @ $312.50 → $284.00</span>
                          <span className="font-semibold text-[#059669]">+$1,350</span>
                        </div>
                        <div className="flex justify-between">
                          <span>BUY tSPY @ $568.20 → $596.00</span>
                          <span className="font-semibold text-[#059669]">+$1,003</span>
                        </div>
                        <div className="pt-1 text-neutral-400">
                          + 5 MORE SETTLED TRADES
                        </div>
                      </div>
                    ) : null}
                  </GlitchRedact>
                </div>
              </div>

              <p className="mt-4 font-mono text-[11px] text-neutral-500">
                No entries. No exits. No copy-trading. No front-running.
              </p>
            </div>

            {/* Right: Public Proven Claims */}
            <div className="lg:col-span-6 flex flex-col justify-between border-2 border-[#0A0A0A] bg-white p-6">
              <div className="mb-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-[#059669]">
                <span>WHAT GOES PUBLIC (GROTH16)</span>
                <span>VERIFIED ON BASE</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between border border-[#0A0A0A] p-4">
                  <div>
                    <div className="font-display text-3xl leading-none tracking-[0.04em]">
                      12-MONTH RETURN ABOVE 30%
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-neutral-500">
                      {peekLocal
                        ? `ACTUAL LOCAL RETURN: +${portfolioStats.returnPct}%`
                        : "EXACT RETURN HIDDEN"}
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                </div>

                <div className="flex items-center justify-between border border-[#0A0A0A] p-4">
                  <div>
                    <div className="font-display text-3xl leading-none tracking-[0.04em]">
                      NEVER HELD OVER 10% IN ONE STOCK
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-neutral-500">
                      CONCENTRATION RISK PROVEN ACROSS ALL EPOCHS
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                </div>

                <div className="flex items-center justify-between border border-[#0A0A0A] p-4">
                  <div>
                    <div className="font-display text-3xl leading-none tracking-[0.04em]">
                      NEVER TRADED AN INSIDER-LISTED NAME
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-neutral-500">
                      CLEAN-BOOK COMPLIANCE VERIFIED AGAINST PUBLIC LIST
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between pt-2 font-mono text-xs">
                <Link
                  href="/prove"
                  className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:underline"
                >
                  TRY THE PROVER <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/verify/op_7f3a9c21"
                  className="inline-flex items-center gap-1 text-neutral-500 uppercase tracking-wider hover:text-[#050505]"
                >
                  SAMPLE VERIFIER <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS — HAIRLINE 3-STEP STRIP */}
      <section className="border-t border-[#0A0A0A] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
            <div className="border-t-2 border-[#0A0A0A] pt-5">
              <span className="font-mono text-xs text-neutral-400">01</span>
              <h3 className="font-display mt-2 text-4xl tracking-[0.04em]">
                SHIELD BALANCES
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Deposit USDC or tokenized stocks (tNVDA, tAAPL, tTSLA, tSPY)
                into Poseidon commitment notes and encrypted euint256 balances.
              </p>
            </div>

            <div className="border-t-2 border-[#0A0A0A] pt-5">
              <span className="font-mono text-xs text-neutral-400">02</span>
              <h3 className="font-display mt-2 text-4xl tracking-[0.04em]">
                SEALED-BID BATCHES
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Submit encrypted limit orders into timed epochs. Matching runs
                on encrypted state—only the batch settlement proof goes public.
              </p>
            </div>

            <div className="border-t-2 border-[#0A0A0A] pt-5">
              <span className="font-mono text-xs text-neutral-400">03</span>
              <h3 className="font-display mt-2 text-4xl tracking-[0.04em]">
                PROVE YOUR EDGE
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Generate client-side Groth16 proofs of return, risk limits, and
                compliance—verifiable by any allocator on Base.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CLOSING BAND */}
      <section className="bg-[#050505] text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-5xl leading-[0.95] tracking-[0.03em] sm:text-6xl">
              YOUR ALPHA STAYS SECRET.
              <br />
              YOUR CREDIBILITY DOESN&apos;T.
            </h2>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/trade"
              className="inline-flex items-center gap-2 bg-white px-7 py-3.5 font-display text-2xl tracking-[0.1em] text-[#050505] hover:bg-neutral-200 transition-colors"
            >
              OPEN TERMINAL <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/vault"
              className="inline-flex items-center border border-white/40 px-7 py-3.5 font-display text-2xl tracking-[0.1em] text-white hover:border-white transition-colors"
            >
              SHIELD VAULT
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
