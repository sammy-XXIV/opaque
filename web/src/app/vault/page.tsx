"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { Address, Hex } from "viem";
import { GlitchRedact } from "@/components/GlitchRedact";
import { onchainFaucetMint, onchainShieldDeposit } from "@/lib/onchain";
import { AssetSymbol, useOpaque } from "@/lib/opaque-store";

const ALL_ASSETS: AssetSymbol[] = ["USDC", "tNVDA", "tAAPL", "tTSLA", "tSPY"];

export default function VaultPage() {
  const {
    isLiveWallet,
    walletAddress,
    publicBalances,
    shieldedBalances,
    notes,
    faucetMint,
    depositShielded,
    withdrawShielded,
    refreshOnchainBalances,
  } = useOpaque();

  const [decrypted, setDecrypted] = useState(false);
  const [depositAsset, setDepositAsset] = useState<AssetSymbol>("USDC");
  const [depositAmount, setDepositAmount] = useState("10000");

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) return;
    const note = depositShielded(depositAsset, amt);
    if (note && isLiveWallet) {
      try {
        await onchainShieldDeposit(
          walletAddress as Address,
          depositAsset,
          amt,
          note.commitment as Hex
        );
        await refreshOnchainBalances();
      } catch {
        // user cancelled tx; local note still shown
      }
    }
  };

  const handleFaucet = async () => {
    if (isLiveWallet) {
      try {
        await onchainFaucetMint(
          walletAddress as Address,
          depositAsset,
          depositAsset === "USDC" ? 50000 : 25
        );
        await refreshOnchainBalances();
        return;
      } catch {
        // user cancelled tx
      }
    }
    ALL_ASSETS.forEach((s) => faucetMint(s));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#0A0A0A] pb-4">
        <h1 className="font-display text-5xl leading-none tracking-[0.05em]">
          SHIELDED VAULT
        </h1>

        <div className="flex items-center gap-2">
          <button
            onClick={handleFaucet}
            className="border border-[#0A0A0A] px-3 py-2 font-mono text-xs uppercase hover:bg-neutral-100 cursor-pointer"
          >
            + FAUCET
          </button>
          <button
            onClick={() => setDecrypted((v) => !v)}
            className={`inline-flex items-center gap-2 border border-[#0A0A0A] px-4 py-2 font-mono text-xs uppercase cursor-pointer ${
              decrypted ? "bg-[#050505] text-[#00E5C3]" : "bg-white text-[#050505]"
            }`}
          >
            {decrypted ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {decrypted ? "MASK" : "DECRYPT"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Shielded Balances */}
        <div className="lg:col-span-7 border-2 border-[#0A0A0A] bg-white p-6">
          <div className="divide-y divide-[#E2E2DD]">
            {ALL_ASSETS.map((sym, idx) => (
              <div key={sym} className="grid grid-cols-12 items-center py-3 gap-2">
                <div className="col-span-3 font-display text-2xl tracking-[0.06em]">
                  {sym}
                </div>
                <div className="col-span-4 font-mono text-xs text-neutral-500">
                  {publicBalances[sym].toLocaleString()} public
                </div>
                <div className="col-span-5">
                  <GlitchRedact
                    variant="bar"
                    seed={500 + idx * 23}
                    revealed={decrypted}
                    label="ENCRYPTED"
                    onClick={() => setDecrypted((v) => !v)}
                  >
                    <span className="font-mono text-sm font-bold text-[#059669]">
                      {shieldedBalances[sym].toLocaleString()} {sym}
                    </span>
                  </GlitchRedact>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shield Deposit */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleDeposit}
            className="border-2 border-[#0A0A0A] bg-white p-6 space-y-4"
          >
            <h2 className="font-display text-3xl tracking-[0.06em]">SHIELD</h2>

            <select
              value={depositAsset}
              onChange={(e) => setDepositAsset(e.target.value as AssetSymbol)}
              className="w-full border border-[#0A0A0A] px-3 py-2 font-mono text-sm font-semibold focus:outline-none"
            >
              {ALL_ASSETS.map((s) => (
                <option key={s} value={s}>
                  {s} ({publicBalances[s].toLocaleString()})
                </option>
              ))}
            </select>

            <input
              type="number"
              step="any"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full border border-[#0A0A0A] px-3 py-2 font-mono text-base font-semibold focus:outline-none"
            />

            <button
              type="submit"
              className="w-full bg-[#050505] py-3 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 cursor-pointer"
            >
              DEPOSIT TO NOTE
            </button>
          </form>
        </div>
      </div>

      {/* Unspent Notes */}
      <div className="mt-6 border border-[#0A0A0A] bg-white p-5">
        <h2 className="font-display mb-3 text-2xl tracking-[0.06em]">
          SHIELDED NOTES
        </h2>
        <div className="divide-y divide-[#E2E2DD] font-mono text-xs">
          {notes.filter((n) => !n.spent).map((note, idx) => (
            <div key={note.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span className="font-display text-xl leading-none">{note.symbol}</span>
              <GlitchRedact
                variant="inline"
                seed={700 + idx * 11}
                revealed={decrypted}
                label="REDACTED"
                onClick={() => setDecrypted((v) => !v)}
              >
                <span className="font-semibold">
                  {note.amount.toLocaleString()} {note.symbol}
                </span>
              </GlitchRedact>
              <span className="text-neutral-500">
                {note.commitment.slice(0, 14)}...{note.commitment.slice(-6)}
              </span>
              <button
                onClick={() => withdrawShielded(note.id)}
                className="border border-[#0A0A0A] px-2.5 py-1 text-[11px] hover:bg-[#050505] hover:text-white cursor-pointer"
              >
                WITHDRAW
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
