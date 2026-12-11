"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Droplets, Eye, EyeOff, KeyRound } from "lucide-react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { AssetSymbol, useOpaque } from "@/lib/opaque-store";

const ALL_ASSETS: AssetSymbol[] = ["USDC", "tNVDA", "tAAPL", "tTSLA", "tSPY"];

export default function VaultPage() {
  const {
    publicBalances,
    shieldedBalances,
    notes,
    faucetMint,
    depositShielded,
    withdrawShielded,
  } = useOpaque();

  const [decrypted, setDecrypted] = useState(false);
  const [depositAsset, setDepositAsset] = useState<AssetSymbol>("USDC");
  const [depositAmount, setDepositAmount] = useState("10000");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) return;
    const note = depositShielded(depositAsset, amt);
    if (note) {
      setStatusMsg(
        `SHIELDED ${amt.toLocaleString()} ${depositAsset} // POSEIDON NOTE: ${note.commitment.slice(0, 18)}...`
      );
    } else {
      setStatusMsg("INSUFFICIENT PUBLIC WALLET BALANCE — USE FAUCET ABOVE");
    }
  };

  const handleWithdraw = (noteId: string) => {
    const spent = withdrawShielded(noteId);
    if (spent) {
      setStatusMsg(
        `WITHDREW ${spent.amount.toLocaleString()} ${spent.symbol} // NULLIFIER: ${spent.nullifier?.slice(0, 18)}...`
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#0A0A0A] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            SHIELDED POSEIDON NOTES + INCO euint256 BALANCES
          </p>
          <h1 className="font-display mt-1 text-5xl tracking-[0.05em]">
            SHIELDED VAULT
          </h1>
        </div>

        <button
          onClick={() => setDecrypted((v) => !v)}
          className={`inline-flex items-center gap-2 border-2 border-[#0A0A0A] px-5 py-2.5 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer ${
            decrypted
              ? "bg-[#050505] text-[#00E5C3]"
              : "bg-white text-[#050505] hover:bg-[#050505] hover:text-white"
          }`}
        >
          {decrypted ? (
            <>
              <EyeOff className="h-4 w-4" /> RE-MASK BALANCES
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" /> DECRYPT LOCALLY (EIP-712)
            </>
          )}
        </button>
      </div>

      {/* Base Sepolia Faucet Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#0A0A0A] bg-white px-4 py-3">
        <div className="flex items-center gap-2 font-mono text-xs">
          <Droplets className="h-4 w-4 text-[#050505]" />
          <span className="font-semibold">BASE SEPOLIA TESTNET FAUCET:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {ALL_ASSETS.map((sym) => (
            <button
              key={sym}
              onClick={() => {
                faucetMint(sym);
                setStatusMsg(`MINTED TESTNET ${sym === "USDC" ? "50,000 USDC" : `25 ${sym}`} TO PUBLIC WALLET`);
              }}
              className="border border-[#0A0A0A] bg-[#FAFAFA] px-3 py-1 font-mono text-xs hover:bg-[#050505] hover:text-white transition-colors cursor-pointer"
            >
              + {sym === "USDC" ? "50K USDC" : `25 ${sym}`}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="mb-6 flex items-center gap-2 border border-[#059669] bg-emerald-50/70 px-4 py-2.5 font-mono text-xs text-[#059669]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Balances Table */}
        <div className="lg:col-span-7 border-2 border-[#0A0A0A] bg-white p-6">
          <h2 className="font-display mb-4 text-3xl tracking-[0.06em]">
            ASSET BALANCES
          </h2>
          <div className="divide-y divide-[#E2E2DD]">
            {ALL_ASSETS.map((sym, idx) => (
              <div
                key={sym}
                className="grid grid-cols-12 items-center py-3.5 gap-2"
              >
                <div className="col-span-3 font-display text-2xl tracking-[0.06em]">
                  {sym}
                </div>
                <div className="col-span-4 font-mono text-xs">
                  <div className="text-[10px] text-neutral-400">PUBLIC WALLET</div>
                  <div className="font-semibold">
                    {publicBalances[sym].toLocaleString()} {sym}
                  </div>
                </div>
                <div className="col-span-5">
                  <div className="mb-1 font-mono text-[10px] text-neutral-400">
                    SHIELDED (euint256)
                  </div>
                  <GlitchRedact
                    variant="bar"
                    seed={500 + idx * 23}
                    revealed={decrypted}
                    label="ENCRYPTED // euint256"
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

        {/* Shield Deposit Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleDeposit}
            className="border-2 border-[#0A0A0A] bg-white p-6 shadow-[6px_6px_0px_#050505]"
          >
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
              <ArrowDownToLine className="h-3.5 w-3.5 text-[#050505]" />
              MINT SHIELDED POSEIDON NOTE
            </div>
            <h2 className="font-display mt-1 text-3xl tracking-[0.06em]">
              SHIELD ASSETS
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block font-mono text-[11px] uppercase text-neutral-500">
                  ASSET
                </label>
                <select
                  value={depositAsset}
                  onChange={(e) => setDepositAsset(e.target.value as AssetSymbol)}
                  className="w-full border border-[#0A0A0A] bg-[#FAFAFA] px-3 py-2.5 font-mono text-sm font-semibold focus:bg-white focus:outline-none"
                >
                  {ALL_ASSETS.map((s) => (
                    <option key={s} value={s}>
                      {s} (Public: {publicBalances[s].toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] uppercase text-neutral-500">
                  AMOUNT TO SHIELD
                </label>
                <input
                  type="number"
                  step="any"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full border border-[#0A0A0A] bg-[#FAFAFA] px-3 py-2.5 font-mono text-base font-semibold focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#050505] py-3.5 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                DEPOSIT INTO SHIELDED NOTE
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Shielded Notes Commitment Ledger */}
      <div className="mt-8 border border-[#0A0A0A] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            <h2 className="font-display text-2xl tracking-[0.06em]">
              POSEIDON NOTE COMMITMENTS (MERKLE TREE)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-neutral-500">
            SPEND VIA ZK NULLIFIER PROOF
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#0A0A0A] text-[10px] uppercase tracking-widest text-neutral-500">
                <th className="py-2 pr-3">ASSET</th>
                <th className="py-2 pr-3">AMOUNT</th>
                <th className="py-2 pr-3">POSEIDON COMMITMENT</th>
                <th className="py-2 pr-3">STATUS</th>
                <th className="py-2 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2DD]">
              {notes.map((note, idx) => (
                <tr key={note.id}>
                  <td className="py-3 pr-3 font-display text-xl leading-none">
                    {note.symbol}
                  </td>
                  <td className="py-3 pr-3">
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
                  </td>
                  <td className="py-3 pr-3 text-neutral-600">
                    {note.commitment.slice(0, 18)}...{note.commitment.slice(-6)}
                  </td>
                  <td className="py-3 pr-3">
                    {note.spent ? (
                      <span className="text-neutral-400">SPENT (NULLIFIED)</span>
                    ) : (
                      <span className="text-[#059669]">UNSPENT NOTE</span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {!note.spent && (
                      <button
                        onClick={() => handleWithdraw(note.id)}
                        className="inline-flex items-center gap-1 border border-[#0A0A0A] px-2.5 py-1 text-[11px] hover:bg-[#050505] hover:text-white transition-colors cursor-pointer"
                      >
                        <ArrowUpFromLine className="h-3 w-3" /> ZK WITHDRAW
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
