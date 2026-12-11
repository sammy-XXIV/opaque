"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Lock, RefreshCw, ShieldAlert, Zap } from "lucide-react";
import { GlitchRedact } from "@/components/GlitchRedact";
import { AssetSymbol, MARKET_ASSETS, useOpaque } from "@/lib/opaque-store";

export default function TradePage() {
  const {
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
  const [lastClearedRoot, setLastClearedRoot] = useState<string | null>(null);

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
    await new Promise((r) => setTimeout(r, 550));
    const ord = submitSealedOrder({
      symbol: selectedSymbol,
      side,
      limitPrice: p,
      quantity: q,
    });
    setLastCipherHandle(ord.ciphertextHandle);
    setIsEncrypting(false);
  };

  const handleClearBatch = async () => {
    setIsClearing(true);
    await new Promise((r) => setTimeout(r, 700));
    const cleared = clearBatchNow(selectedSymbol);
    setLastClearedRoot(cleared.settlementRoot);
    setIsClearing(false);
  };

  const notional = (parseFloat(limitPrice) || 0) * (parseFloat(quantity) || 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Market Selector Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {MARKET_ASSETS.map((asset) => {
          const isSelected = asset.symbol === selectedSymbol;
          return (
            <button
              key={asset.symbol}
              onClick={() => handleSelectAsset(asset.symbol)}
              className={`border p-3.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? "border-[#0A0A0A] bg-[#050505] text-white shadow-[4px_4px_0px_#00E5C3]"
                  : "border-[#0A0A0A] bg-white text-[#050505] hover:bg-neutral-50"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl tracking-[0.06em]">
                  {asset.symbol}
                </span>
                <span
                  className={`font-mono text-xs ${
                    asset.change24h >= 0 ? "text-[#00E5C3]" : "text-[#FF2A85]"
                  }`}
                >
                  {asset.change24h >= 0 ? "+" : ""}
                  {asset.change24h}%
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-xs">
                <span>${asset.refPrice.toFixed(2)}</span>
                <span className={isSelected ? "text-neutral-400" : "text-neutral-500"}>
                  REF ORACLE
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Trading Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left / Center: Sealed Batch Chamber */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="border-2 border-[#0A0A0A] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0A0A0A] pb-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                  <Lock className="h-3.5 w-3.5 text-[#050505]" />
                  INCO LIGHTNING ENCRYPTED BATCH CHAMBER
                </div>
                <h1 className="font-display mt-1 text-4xl tracking-[0.05em]">
                  {activeAsset.symbol} // BATCH #{String(epochId).padStart(3, "0")}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="border border-[#0A0A0A] bg-[#FAFAFA] px-4 py-2 text-right">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                    NEXT CLEAR
                  </div>
                  <div className="font-display text-3xl leading-none">
                    00:{String(epochSecondsLeft).padStart(2, "0")}
                  </div>
                </div>
                <button
                  onClick={handleClearBatch}
                  disabled={isClearing}
                  className="inline-flex items-center gap-2 bg-[#050505] px-4 py-3 font-display text-xl tracking-[0.08em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${isClearing ? "animate-spin" : ""}`} />
                  {isClearing ? "CLEARING..." : "CLEAR BATCH"}
                </button>
              </div>
            </div>

            {/* Zero-Leak Notice */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 bg-[#FAFAFA] border border-[#E2E2DD] px-4 py-2.5 font-mono text-xs">
              <span className="flex items-center gap-2 text-neutral-700">
                <ShieldAlert className="h-4 w-4 text-[#050505]" />
                ORDERBOOK DEPTH IS FULLY ENCRYPTED ONCHAIN — ZERO PRICE OR SIZE LEAKS
              </span>
              <span className="font-semibold text-[#050505]">
                {activeOrders.length} SEALED ORDERS IN EPOCH
              </span>
            </div>

            {lastClearedRoot && (
              <div className="mt-4 flex items-center justify-between border border-[#059669] bg-emerald-50/60 px-4 py-2.5 font-mono text-xs text-[#059669]">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  BATCH SETTLED ON BASE SEPOLIA // ROOT: {lastClearedRoot.slice(0, 18)}...
                </span>
                <span className="uppercase">TRADES ADDED TO LOCAL LEDGER</span>
              </div>
            )}

            {/* Sealed Ciphertext Queue */}
            <div className="mt-5 space-y-3">
              <div className="grid grid-cols-12 px-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                <span className="col-span-4">CIPHERTEXT HANDLE</span>
                <span className="col-span-5">ENCRYPTED ORDER (SIDE / PRICE / QTY)</span>
                <span className="col-span-3 text-right">TIME</span>
              </div>

              {activeOrders.map((order, idx) => (
                <div
                  key={order.id}
                  className="grid grid-cols-12 items-center border border-[#E2E2DD] bg-[#FAFAFA] px-3 py-2.5"
                >
                  <div className="col-span-4 font-mono text-xs text-[#050505] truncate pr-2">
                    {order.ciphertextHandle}
                    {order.isMine && (
                      <span className="ml-2 inline-block bg-[#050505] px-1.5 py-0.5 text-[9px] text-[#00E5C3]">
                        YOU
                      </span>
                    )}
                  </div>

                  <div className="col-span-5">
                    <GlitchRedact
                      variant="bar"
                      seed={300 + idx * 19}
                      proving={isClearing}
                      label={
                        order.isMine
                          ? `SEALED // LOCAL: ${order.localSide} ${order.localQty} @ $${order.localPrice}`
                          : "REDACTED // euint256"
                      }
                    />
                  </div>

                  <div className="col-span-3 text-right font-mono text-xs text-neutral-500">
                    {order.submittedAt}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Public Settlement Tape */}
          <div className="border border-[#0A0A0A] bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl tracking-[0.06em]">
                PUBLIC SETTLEMENT TAPE (PROOFS ONLY)
              </h2>
              <span className="font-mono text-[11px] text-neutral-500">
                NO FILLS · NO ADDRESSES · NO POSITIONS
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#0A0A0A] text-[10px] uppercase tracking-widest text-neutral-500">
                    <th className="py-2 pr-3">EPOCH</th>
                    <th className="py-2 pr-3">MARKET</th>
                    <th className="py-2 pr-3">SEALED</th>
                    <th className="py-2 pr-3">SETTLEMENT ROOT</th>
                    <th className="py-2 pr-3">PROOF</th>
                    <th className="py-2 text-right">CLEARED</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E2DD]">
                  {settledBatches.map((b) => (
                    <tr key={`${b.epochId}-${b.txHash}`} className="hover:bg-[#FAFAFA]">
                      <td className="py-2.5 pr-3 font-semibold">
                        #{String(b.epochId).padStart(3, "0")}
                      </td>
                      <td className="py-2.5 pr-3 font-display text-lg leading-none">
                        {b.symbol}
                      </td>
                      <td className="py-2.5 pr-3">{b.orderCount} ORDERS</td>
                      <td className="py-2.5 pr-3 text-neutral-600">
                        {b.settlementRoot.slice(0, 14)}...{b.settlementRoot.slice(-6)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1 text-[#059669]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> VERIFIED
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-neutral-500">{b.clearedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Encrypted Order Ticket */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handleSubmitOrder}
            className="border-2 border-[#0A0A0A] bg-white p-6 shadow-[6px_6px_0px_#050505]"
          >
            <div className="border-b border-[#E2E2DD] pb-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                SEALED ORDER TICKET
              </span>
              <h2 className="font-display text-3xl tracking-[0.06em]">
                ENCRYPT &amp; SUBMIT {selectedSymbol}
              </h2>
            </div>

            {/* Side Toggle */}
            <div className="mt-4 grid grid-cols-2 border border-[#0A0A0A]">
              <button
                type="button"
                onClick={() => setSide("BUY")}
                className={`py-2.5 font-display text-xl tracking-[0.1em] transition-colors cursor-pointer ${
                  side === "BUY"
                    ? "bg-[#050505] text-[#00E5C3]"
                    : "bg-white text-[#050505] hover:bg-neutral-50"
                }`}
              >
                SEALED BUY
              </button>
              <button
                type="button"
                onClick={() => setSide("SELL")}
                className={`py-2.5 font-display text-xl tracking-[0.1em] transition-colors cursor-pointer ${
                  side === "SELL"
                    ? "bg-[#050505] text-[#FF2A85]"
                    : "bg-white text-[#050505] hover:bg-neutral-50"
                }`}
              >
                SEALED SELL
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1 flex justify-between font-mono text-[11px] uppercase text-neutral-500">
                  <label htmlFor="limit-price">LIMIT PRICE (USDC)</label>
                  <span>REF ${activeAsset.refPrice.toFixed(2)}</span>
                </div>
                <input
                  id="limit-price"
                  type="number"
                  step="0.01"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full border border-[#0A0A0A] bg-[#FAFAFA] px-3 py-2.5 font-mono text-base font-semibold focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between font-mono text-[11px] uppercase text-neutral-500">
                  <label htmlFor="order-qty">QUANTITY ({selectedSymbol})</label>
                  <span>
                    SHIELDED:{" "}
                    {side === "BUY"
                      ? `$${shieldedBalances.USDC.toLocaleString()} USDC`
                      : `${shieldedBalances[selectedSymbol]} ${selectedSymbol}`}
                  </span>
                </div>
                <input
                  id="order-qty"
                  type="number"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border border-[#0A0A0A] bg-[#FAFAFA] px-3 py-2.5 font-mono text-base font-semibold focus:bg-white focus:outline-none"
                />
              </div>

              {/* Encrypted Preview Box */}
              <div className="border border-[#E2E2DD] bg-[#FAFAFA] p-3 font-mono text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-neutral-500">EST. NOTIONAL</span>
                  <span className="font-semibold">
                    ${notional.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">ENCRYPTION</span>
                  <span className="text-[#050505]">INCO euint256 + ebool</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">ONCHAIN VISIBILITY</span>
                  <span className="text-[#059669]">ZERO REVEALS</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isEncrypting}
                className="flex w-full items-center justify-center gap-2 bg-[#050505] py-3.5 font-display text-2xl tracking-[0.1em] text-white transition-colors hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
              >
                <Zap className="h-4 w-4 text-[#00E5C3]" />
                {isEncrypting ? "ENCRYPTING CIPHERTEXT..." : "ENCRYPT & SEAL ORDER"}
              </button>

              {lastCipherHandle && (
                <div className="border border-[#0A0A0A] bg-[#050505] p-3 font-mono text-[11px] text-white">
                  <div className="text-[#00E5C3]">SEALED IN BATCH #{epochId}</div>
                  <div className="mt-1 truncate text-neutral-300">
                    HANDLE: {lastCipherHandle}
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
