"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Lock, Radio } from "lucide-react";
import { useOpaque } from "@/lib/opaque-store";

const NAV_ITEMS = [
  { href: "/trade", label: "TRADE" },
  { href: "/vault", label: "VAULT" },
  { href: "/prove", label: "PROVE" },
  { href: "/verify/op_7f3a9c21", label: "VERIFY" },
];

export function Navbar() {
  const pathname = usePathname();
  const { walletConnected, walletAddress, toggleWallet, epochId, epochSecondsLeft } = useOpaque();

  return (
    <header className="sticky top-0 z-50 border-b border-[#0A0A0A] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-4">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="relative inline-block h-6 w-6 bg-[#050505]">
              <span className="absolute -left-0.5 top-1 h-1 w-1 bg-[#00E5C3]" />
              <span className="absolute -right-0.5 bottom-1.5 h-1 w-1 bg-[#FF2A85]" />
              <span className="absolute -left-1 bottom-0.5 h-[2px] w-2 bg-[#050505]" />
              <span className="absolute -right-1 top-1 h-[2px] w-2 bg-[#050505]" />
            </span>
            <span className="font-display text-3xl leading-none tracking-[0.08em] text-[#050505] glitch-hover">
              OPAQUE
            </span>
          </Link>
          <span className="hidden sm:inline-flex items-center gap-1.5 border border-[#0A0A0A] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0A0A0A]">
            <Radio className="h-2.5 w-2.5 text-[#059669]" />
            BASE SEPOLIA
          </span>
        </div>

        {/* Primary Nav */}
        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href.startsWith("/verify")
                ? pathname.startsWith("/verify")
                : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-display px-3 py-1.5 text-xl leading-none tracking-[0.08em] transition-colors ${
                  active
                    ? "bg-[#050505] text-white"
                    : "text-[#0A0A0A] hover:bg-neutral-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Live Batch + Wallet */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/trade"
            className="flex items-center gap-2 border border-[#E2E2DD] bg-[#FAFAFA] px-2.5 py-1 font-mono text-[11px] text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
          >
            <Lock className="h-3 w-3 text-[#0A0A0A]" />
            <span>BATCH #{String(epochId).padStart(3, "0")}</span>
            <span className="text-neutral-400">|</span>
            <span className="font-semibold text-[#059669]">
              00:{String(epochSecondsLeft).padStart(2, "0")}
            </span>
          </Link>

          <button
            onClick={toggleWallet}
            className={`flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
              walletConnected
                ? "border-[#0A0A0A] bg-[#050505] text-white hover:bg-neutral-800"
                : "border-[#0A0A0A] bg-white text-[#0A0A0A] hover:bg-[#050505] hover:text-white"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#00E5C3]" />
            {walletConnected
              ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
              : "CONNECT WALLET"}
          </button>
        </div>
      </div>
    </header>
  );
}
