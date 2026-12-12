"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOpaque } from "@/lib/opaque-store";

const NAV_ITEMS = [
  { href: "/trade", label: "TRADE" },
  { href: "/vault", label: "VAULT" },
  { href: "/prove", label: "PROVE" },
  { href: "/verify/op_7f3a9c21", label: "VERIFY" },
];

export function Navbar() {
  const pathname = usePathname();
  const { walletConnected, isLiveWallet, walletAddress, toggleWallet } = useOpaque();

  return (
    <header className="sticky top-0 z-50 border-b border-[#0A0A0A] bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="relative inline-block h-5 w-5 bg-[#050505]">
            <span className="absolute -left-0.5 top-1 h-1 w-1 bg-[#00E5C3]" />
            <span className="absolute -right-0.5 bottom-1 h-1 w-1 bg-[#FF2A85]" />
          </span>
          <span className="font-display text-3xl leading-none tracking-[0.08em] text-[#050505] glitch-hover">
            OPAQUE
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const active = item.href.startsWith("/verify")
              ? pathname.startsWith("/verify")
              : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-display px-3 py-1 text-xl leading-none tracking-[0.08em] transition-colors ${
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

        <button
          onClick={toggleWallet}
          className={`inline-flex items-center gap-2 border px-2.5 sm:px-3 py-1 font-mono text-[10px] sm:text-[11px] uppercase tracking-wider transition-colors cursor-pointer ${
            walletConnected
              ? "border-[#0A0A0A] bg-[#050505] text-white"
              : "border-[#0A0A0A] bg-white text-[#0A0A0A] hover:bg-[#050505] hover:text-white"
          }`}
          title={isLiveWallet ? "Connected to Base Sepolia (click to switch to Demo)" : "Click to connect MetaMask on Base Sepolia"}
        >
          {isLiveWallet && <span className="h-2 w-2 rounded-full bg-[#00E5C3]" />}
          {isLiveWallet
            ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
            : "CONNECT"}
        </button>
      </div>
    </header>
  );
}
