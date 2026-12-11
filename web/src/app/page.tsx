"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { useOpaque } from "@/lib/opaque-store";

export default function HomePage() {
  const [peekLocal, setPeekLocal] = useState(false);
  const { portfolioStats } = useOpaque();

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-6xl items-center px-4 py-12 sm:px-6">
      <div className="grid w-full grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
        {/* Left: Monumental Headline */}
        <div className="lg:col-span-7">
          <h1 className="font-display text-6xl leading-[0.9] tracking-[0.03em] text-[#050505] sm:text-7xl lg:text-[6rem]">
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
            PROVE EVERY EDGE.
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-neutral-600">
            Sealed-bid batch exchange for tokenized stocks on Base. Zero reveals
            onchain. Zero-knowledge proof of your track record.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/trade"
              className="group inline-flex items-center gap-3 bg-[#050505] px-7 py-3 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800"
            >
              TRADE
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/prove"
              className="inline-flex items-center border-2 border-[#0A0A0A] bg-white px-7 py-2.5 font-display text-2xl tracking-[0.1em] text-[#050505] hover:bg-[#050505] hover:text-white transition-colors"
            >
              PROVE TRACK RECORD
            </Link>
          </div>
        </div>

        {/* Right: Redacted Monolith + Proven Claims */}
        <div className="lg:col-span-5">
          <div className="border-2 border-[#0A0A0A] bg-white p-6">
            <div className="flex items-center justify-between pb-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500">
                ZK TRACK RECORD
              </span>
              <button
                onClick={() => setPeekLocal((v) => !v)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#050505] hover:underline cursor-pointer"
              >
                {peekLocal ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> REDACT
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> PEEK
                  </>
                )}
              </button>
            </div>

            <div className="my-4">
              <GlitchRedact
                variant="hero"
                seed={77}
                revealed={peekLocal}
                label="9 TRADES REDACTED"
                onClick={() => setPeekLocal((v) => !v)}
              >
                {peekLocal ? (
                  <div className="w-full border border-[#0A0A0A] bg-[#FAFAFA] p-4 font-mono text-xs text-[#050505] space-y-1.5">
                    <div className="flex justify-between">
                      <span>BUY tNVDA</span>
                      <span className="text-[#059669]">+$2,697</span>
                    </div>
                    <div className="flex justify-between">
                      <span>BUY tAAPL</span>
                      <span className="text-[#059669]">+$1,246</span>
                    </div>
                    <div className="flex justify-between">
                      <span>SELL tTSLA</span>
                      <span className="text-[#059669]">+$1,350</span>
                    </div>
                    <div className="pt-1 text-neutral-400">
                      + 6 MORE PRIVATE TRADES
                    </div>
                  </div>
                ) : null}
              </GlitchRedact>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E2E2DD]">
              <div className="p-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                <div className="font-display mt-1 text-2xl leading-none">
                  &ge; 30%
                </div>
                <div className="font-mono text-[10px] text-neutral-500">
                  {peekLocal ? `+${portfolioStats.returnPct}%` : "12M RETURN"}
                </div>
              </div>
              <div className="p-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                <div className="font-display mt-1 text-2xl leading-none">
                  &le; 10%
                </div>
                <div className="font-mono text-[10px] text-neutral-500">
                  MAX WEIGHT
                </div>
              </div>
              <div className="p-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                <div className="font-display mt-1 text-2xl leading-none">
                  CLEAN
                </div>
                <div className="font-mono text-[10px] text-neutral-500">
                  0 INSIDERS
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
