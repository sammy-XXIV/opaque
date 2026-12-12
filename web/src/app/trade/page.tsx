"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, RefreshCw } from "lucide-react";
import type { Address } from "viem";
import { GlitchRedact } from "@/components/GlitchRedact";
import { BASESCAN_SEPOLIA } from "@/lib/deployments";
import { onchainClearBatch, onchainSubmitSealedOrder } from "@/lib/onchain";
import { AssetSymbol, MARKET_ASSETS, useOpaque } from "@/lib/opaque-store";

export default function TradePage() {
  const {
    isLiveWallet,
    walletAddress,
    epochId,
    epochSecondsLeft,
    sealedOrders,
    settledBatches,
    shieldedBalances,
    submitSealedOrder,
    clearBatchNow,
  } = useOpaque();

  const [selectedSymbol, setSelectedSymbol] = useState<Exclude<AssetSymbol, "USDC">>("tNVDA");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [limitPrice, setLimitPrice] = useState("143.00");
  const [quantity, setQuantity] = useState("25");
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [lastCipherHandle, setLastCipherHandle] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);

  const activeAsset = useMemo(
    () => MARKET_ASSETS.find((m) => m.symbol === selectedSymbol)!,
    [selectedSymbol]
  );

  const activeOrders = useMemo(
    () => sealedOrders.filter((o) => o.symbol === selectedSymbol),
    [sealedOrders, selectedSymbol]
  );

  const handleSelectAsset = (symbol: Exclude<AssetSymbol, "USDC">) => {
    setSelectedSymbol(symbol);
    const asset = MARKET_ASSETS.find((m) => m.symbol === symbol)!;
    setLimitPrice(asset.refPrice.toFixed(2));
    setLastCipherHandle(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseFloat(limitPrice);
    const q = parseFloat(quantity);
    if (isNaN(p) || isNaN(q) || p <= 0 || q <= 0) return;

    setIsEncrypting(true);
    setLastTxHash(null);
    try {
      if (isLiveWallet) {
        const tx = await onchainSubmitSealedOrder(
          walletAddress as Address,
          selectedSymbol,
          side,
          p,
          q
        );
        setLastTxHash(tx);
      } else {
        await new Promise((r) => setTimeout(r, 450));
      }
      const ord = submitSealedOrder({
        symbol: selectedSymbol,
        side,
        limitPrice: p,
        quantity: q,
      });
      setLastCipherHandle(ord.ciphertextHandle);
    } finally {
      setIsEncrypting(false);
    }
  };

  const handleClearBatch = async () => {
    setIsClearing(true);
    try {
      if (isLiveWallet) {
        const tx = await onchainClearBatch(walletAddress as Address, selectedSymbol);
        setLastTxHash(tx);
      } else {
        await new Promise((r) => setTimeout(r, 600));
      }
      clearBatchNow(selectedSymbol);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Compact Ticker Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {MARKET_ASSETS.map((asset) => {
          const isSelected = asset.symbol === selectedSymbol;
          return (
            <button
              key={asset.symbol}
              onClick={() => handleSelectAsset(asset.symbol)}
              className={`flex items-baseline gap-3 border px-4 py-2 transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#0A0A0A] bg-[#050505] text-white"
                  : "border-[#0A0A0A] bg-white text-[#050505] hover:bg-neutral-50"
              }`}
            >
              <span className="font-display text-2xl leading-none tracking-[0.06em]">
                {asset.symbol}
              </span>
              <span className="font-mono text-xs">${asset.refPrice.toFixed(2)}</span>
            </button>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Sealed Batch + Settlement Tape */}
        <div className="lg:col-span-8 space-y-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E2DD] pb-4">
              <div className="flex items-baseline gap-4">
                <h1 className="font-display text-4xl leading-none tracking-[0.05em]">
                  {activeAsset.symbol} BATCH #{String(epochId).padStart(3, "0")}
                </h1>
                <span className="font-mono text-xs text-neutral-500">
                  00:{String(epochSecondsLeft).padStart(2, "0")}
                </span>
              </div>

              <button
                onClick={handleClearBatch}
                disabled={isClearing}
                className="inline-flex items-center gap-2 bg-[#050505] px-4 py-2 font-display text-xl tracking-[0.08em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isClearing ? "animate-spin" : ""}`} />
                {isClearing ? "CLEARING..." : "CLEAR BATCH"}
              </button>
            </div>

            {/* Sealed Ciphertext Rows */}
            <div className="mt-5 space-y-2.5">
              {activeOrders.map((order, idx) => (
                <div
                  key={order.id}
                  className="grid grid-cols-12 items-center gap-2 py-1.5"
                >
                  <div className="col-span-4 font-mono text-xs text-neutral-600 truncate">
                    {order.ciphertextHandle.slice(0, 16)}...
                    {order.isMine && (
                      <span className="ml-2 bg-[#050505] px-1.5 py-0.5 text-[9px] text-[#00E5C3]">
                        YOU
                      </span>
                    )}
                  </div>
                  <div className="col-span-6">
                    <GlitchRedact
                      variant="bar"
                      seed={300 + idx * 19}
                      proving={isClearing}
                      label={
                        order.isMine
                          ? `${order.localSide} ${order.localQty} @ $${order.localPrice}`
                          : "REDACTED"
                      }
                    />
                  </div>
                  <div className="col-span-2 text-right font-mono text-[11px] text-neutral-400">
                    {order.submittedAt}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Settlement Tape */}
          <div className="border border-[#0A0A0A] bg-white p-5">
            <h2 className="font-display mb-3 text-2xl tracking-[0.06em]">
              SETTLEMENT PROOFS
            </h2>
            <div className="divide-y divide-[#E2E2DD] font-mono text-xs">
              {settledBatches.slice(0, 5).map((b) => (
                <div
                  key={`${b.epochId}-${b.txHash}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-semibold">
                    #{String(b.epochId).padStart(3, "0")} · {b.symbol}
                  </span>
                  <span className="text-neutral-500">
                    {b.settlementRoot.slice(0, 14)}...{b.settlementRoot.slice(-6)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#059669]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> VERIFIED
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Minimal Sealed Order Ticket */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handleSubmitOrder}
            className="border-2 border-[#0A0A0A] bg-white p-6"
          >
            <div className="grid grid-cols-2 border border-[#0A0A0A]">
              <button
                type="button"
                onClick={() => setSide("BUY")}
                className={`py-2 font-display text-xl tracking-[0.1em] cursor-pointer ${
                  side === "BUY" ? "bg-[#050505] text-[#00E5C3]" : "bg-white text-[#050505]"
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setSide("SELL")}
                className={`py-2 font-display text-xl tracking-[0.1em] cursor-pointer ${
                  side === "SELL" ? "bg-[#050505] text-[#FF2A85]" : "bg-white text-[#050505]"
                }`}
              >
                SELL
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block font-mono text-[11px] uppercase text-neutral-500">
                  LIMIT PRICE (USDC)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full border border-[#0A0A0A] px-3 py-2 font-mono text-base font-semibold focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between font-mono text-[11px] uppercase text-neutral-500">
                  <label>QUANTITY</label>
                  <span>
                    {side === "BUY"
                      ? `$${shieldedBalances.USDC.toLocaleString()}`
                      : `${shieldedBalances[selectedSymbol]} ${selectedSymbol}`}
                  </span>
                </div>
                <input
                  type="number"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border border-[#0A0A0A] px-3 py-2 font-mono text-base font-semibold focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isEncrypting}
                className="w-full bg-[#050505] py-3 font-display text-2xl tracking-[0.1em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
              >
                {isEncrypting ? "ENCRYPTING..." : "SEAL ORDER"}
              </button>

              {lastCipherHandle && (
                <div className="bg-[#050505] p-3 font-mono text-[11px] text-[#00E5C3] space-y-1">
                  <div className="truncate">SEALED: {lastCipherHandle}</div>
                  {lastTxHash && (
                    <a
                      href={`${BASESCAN_SEPOLIA}/tx/${lastTxHash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-white underline"
                    >
                      BASESCAN TX <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
