"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Address } from "viem";
import { connectInjectedWallet, fetchOnchainBalances } from "./onchain";

export type AssetSymbol = "USDC" | "tNVDA" | "tAAPL" | "tTSLA" | "tSPY";

export interface MarketAsset {
  symbol: Exclude<AssetSymbol, "USDC">;
  name: string;
  assetId: number;
  refPrice: number;
  change24h: number;
  batchVolumeSealed: string;
}

export const MARKET_ASSETS: MarketAsset[] = [
  { symbol: "tNVDA", name: "NVIDIA Tokenized Equity", assetId: 1, refPrice: 142.8, change24h: 2.94, batchVolumeSealed: "euint256" },
  { symbol: "tAAPL", name: "Apple Tokenized Equity", assetId: 2, refPrice: 231.45, change24h: 0.82, batchVolumeSealed: "euint256" },
  { symbol: "tTSLA", name: "Tesla Tokenized Equity", assetId: 3, refPrice: 348.2, change24h: -1.35, batchVolumeSealed: "euint256" },
  { symbol: "tSPY", name: "S&P 500 ETF Tokenized", assetId: 4, refPrice: 604.1, change24h: 0.46, batchVolumeSealed: "euint256" },
];

export const RESTRICTED_TICKERS = ["tACME", "tINSDR", "tBIOX", "tQCORP"];

export interface ShieldedNote {
  id: string;
  symbol: AssetSymbol;
  amount: number;
  commitment: string;
  createdAt: string;
  spent: boolean;
  nullifier?: string;
}

export interface SealedOrder {
  id: string;
  epochId: number;
  symbol: Exclude<AssetSymbol, "USDC">;
  ciphertextHandle: string;
  submittedAt: string;
  isMine: boolean;
  // Private fields only known locally for the user's own order (never published onchain)
  localSide?: "BUY" | "SELL";
  localPrice?: number;
  localQty?: number;
}

export interface SettledBatch {
  epochId: number;
  symbol: Exclude<AssetSymbol, "USDC">;
  orderCount: number;
  settlementRoot: string;
  txHash: string;
  clearedAt: string;
  proofVerified: boolean;
}

export interface PrivateTrade {
  id: string;
  date: string;
  symbol: Exclude<AssetSymbol, "USDC">;
  side: "BUY" | "SELL";
  entryPrice: number;
  exitPrice: number;
  notionalUsd: number;
  pnlUsd: number;
  maxWeightBps: number; // e.g. 840 = 8.4%
  noteCommitment: string;
}

export interface TrackRecordClaims {
  proveReturn: boolean;
  minReturnPct: number;
  proveConcentration: boolean;
  maxConcentrationPct: number;
  proveCleanBook: boolean;
}

export interface TrackRecordAttestation {
  id: string;
  createdAt: string;
  traderCommitment: string;
  tradeCount: number;
  claims: TrackRecordClaims;
  verifiedOnBase: boolean;
  txHash: string;
  proofHash: string;
  provingMs: number;
  publicSignals: string[];
  groth16Proof: {
    protocol: "groth16";
    curve: "bn128";
    pi_a: [string, string];
    pi_b: [[string, string], [string, string]];
    pi_c: [string, string];
  };
}

function randomHex(bytes: number): string {
  const chars = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < bytes * 2; i++) {
    out += chars[Math.floor(Math.random() * 16)];
  }
  return out;
}

function randomFieldElement(): string {
  let out = "";
  for (let i = 0; i < 38; i++) {
    out += Math.floor(Math.random() * 10).toString();
  }
  return out.replace(/^0+/, "1");
}

const INITIAL_NOTES: ShieldedNote[] = [
  {
    id: "note_01",
    symbol: "USDC",
    amount: 125000,
    commitment: "0x4e9b2c81f70a63d19a4c55b0e21f8871c03d9a14e2b8f012a9c40d7711ab30e9",
    createdAt: "2026-12-10 14:22",
    spent: false,
  },
  {
    id: "note_02",
    symbol: "tNVDA",
    amount: 85,
    commitment: "0x8a1f09d44c2e1b7755f092c1e66b3a80d912f77e3c1a50b4d82e019c77fe421a",
    createdAt: "2026-12-10 18:05",
    spent: false,
  },
  {
    id: "note_03",
    symbol: "tAAPL",
    amount: 42,
    commitment: "0x1d7c88a2e9b40f1266c3a890d5e1f44b2a90c1e77d33b8120f9e4a11c6b2095f",
    createdAt: "2026-12-11 09:41",
    spent: false,
  },
  {
    id: "note_04",
    symbol: "tSPY",
    amount: 30,
    commitment: "0x9f33e1b7a2c84d0195e7b2c60a4f18d3e92b0c71a5d4f8831c2e6b90a41d773c",
    createdAt: "2026-12-11 16:12",
    spent: false,
  },
];

const INITIAL_SEALED_ORDERS: SealedOrder[] = [
  {
    id: "ord_101",
    epochId: 42,
    symbol: "tNVDA",
    ciphertextHandle: "0x9c4e71b2d8a0f319...euint256",
    submittedAt: "23:28:11",
    isMine: false,
  },
  {
    id: "ord_102",
    epochId: 42,
    symbol: "tNVDA",
    ciphertextHandle: "0x3a81f0c9e4b211a7...euint256",
    submittedAt: "23:28:24",
    isMine: false,
  },
  {
    id: "ord_103",
    epochId: 42,
    symbol: "tNVDA",
    ciphertextHandle: "0x7d20b5e1c9f482a3...euint256",
    submittedAt: "23:28:39",
    isMine: false,
  },
  {
    id: "ord_104",
    epochId: 42,
    symbol: "tAAPL",
    ciphertextHandle: "0x5f19a8c3d0e72b61...euint256",
    submittedAt: "23:28:42",
    isMine: false,
  },
  {
    id: "ord_105",
    epochId: 42,
    symbol: "tTSLA",
    ciphertextHandle: "0x2b94e6f0a1c38d55...euint256",
    submittedAt: "23:28:50",
    isMine: false,
  },
];

const INITIAL_SETTLED_BATCHES: SettledBatch[] = [
  {
    epochId: 41,
    symbol: "tNVDA",
    orderCount: 11,
    settlementRoot: "0x6a2f9e1c4b80d732a15f0c9e8b4d2a17c6e3f091b2a4d8e7c5f1a3b90e2d4c81",
    txHash: "0x84c1b7e2f903a45d6c12e8f7a0b3d9c4e5f1a2b8c7d6e9f0a1b2c3d4e5f60718",
    clearedAt: "23:27:00",
    proofVerified: true,
  },
  {
    epochId: 40,
    symbol: "tSPY",
    orderCount: 7,
    settlementRoot: "0x1c8b4e9a2f07d531e6a8c4b9f2d0e7a3c1b5f8d9a2e4c6b0f1a3d5e7c9b2a4f6",
    txHash: "0x39d2a8f4c1b6e705a9f3d2c8b4e1a6f7c0d9e2b5a8f1c4d7e0b3a6f9c2d5e8a1",
    clearedAt: "23:26:00",
    proofVerified: true,
  },
  {
    epochId: 39,
    symbol: "tAAPL",
    orderCount: 9,
    settlementRoot: "0x9e4a1f7c3b82d605a9c1e4f7b2d8a5c3e0f6b9a2d4c7e1f8a3b5c9d2e6f0a4b8",
    txHash: "0x71f0e3a9c5b2d846f1a7c3e9b5d2a8f4c0e6b1d9a3f7c5e2b8d4a0f6c1e9b3d7",
    clearedAt: "23:25:00",
    proofVerified: true,
  },
];

const INITIAL_PRIVATE_TRADES: PrivateTrade[] = [
  { id: "tr_01", date: "2026-01-14", symbol: "tNVDA", side: "BUY", entryPrice: 108.4, exitPrice: 124.2, notionalUsd: 18500, pnlUsd: 2697, maxWeightBps: 880, noteCommitment: "0x91a2...4f0c" },
  { id: "tr_02", date: "2026-02-06", symbol: "tAAPL", side: "BUY", entryPrice: 204.1, exitPrice: 219.8, notionalUsd: 16200, pnlUsd: 1246, maxWeightBps: 760, noteCommitment: "0x4c8e...11b2" },
  { id: "tr_03", date: "2026-03-19", symbol: "tSPY", side: "BUY", entryPrice: 542.0, exitPrice: 571.5, notionalUsd: 21000, pnlUsd: 1143, maxWeightBps: 940, noteCommitment: "0x7b3d...88a1" },
  { id: "tr_04", date: "2026-04-28", symbol: "tTSLA", side: "SELL", entryPrice: 312.5, exitPrice: 284.0, notionalUsd: 14800, pnlUsd: 1350, maxWeightBps: 690, noteCommitment: "0x2f19...9e44" },
  { id: "tr_05", date: "2026-06-03", symbol: "tNVDA", side: "BUY", entryPrice: 121.0, exitPrice: 138.6, notionalUsd: 19400, pnlUsd: 2822, maxWeightBps: 910, noteCommitment: "0x5a0c...7d21" },
  { id: "tr_06", date: "2026-07-17", symbol: "tAAPL", side: "BUY", entryPrice: 216.0, exitPrice: 229.4, notionalUsd: 17500, pnlUsd: 1086, maxWeightBps: 810, noteCommitment: "0x8e41...3c90" },
  { id: "tr_07", date: "2026-09-09", symbol: "tSPY", side: "BUY", entryPrice: 568.2, exitPrice: 596.0, notionalUsd: 20500, pnlUsd: 1003, maxWeightBps: 930, noteCommitment: "0x1b7f...6a55" },
  { id: "tr_08", date: "2026-10-22", symbol: "tNVDA", side: "BUY", entryPrice: 129.5, exitPrice: 142.8, notionalUsd: 19800, pnlUsd: 2033, maxWeightBps: 890, noteCommitment: "0x6d32...0f8e" },
  { id: "tr_09", date: "2026-11-18", symbol: "tTSLA", side: "BUY", entryPrice: 318.0, exitPrice: 348.2, notionalUsd: 15600, pnlUsd: 1481, maxWeightBps: 730, noteCommitment: "0x3e9a...5c12" },
];

const INITIAL_ATTESTATION: TrackRecordAttestation = {
  id: "op_7f3a9c21",
  createdAt: "2026-12-11 22:14 UTC",
  traderCommitment: "0x9b4f2e18c7d0a351e8f2c4a9b6d1e0f3a7c5b2d8e4f1a6c9b3d0e7f2a5c8b1d4",
  tradeCount: 9,
  claims: {
    proveReturn: true,
    minReturnPct: 30,
    proveConcentration: true,
    maxConcentrationPct: 10,
    proveCleanBook: true,
  },
  verifiedOnBase: true,
  txHash: "0x92a4f1c8e7b3d056a2c9e4f1b7d8a3c5e0f2b9a4d6c1e8f3a7b5c2d9e4f0a8b6",
  proofHash: "0x4d1e9b7a3c5f8201e6a4c9b2d7f0e3a8c1b5d9f4a2e6c8b0f3a7d1e5c9b4a2f8",
  provingMs: 842,
  publicSignals: [
    "1847291048291048291048291048291048291048",
    "3000",
    "1000",
    "15",
  ],
  groth16Proof: {
    protocol: "groth16",
    curve: "bn128",
    pi_a: ["19482710592837461029384756102938475610", "84729104827163549201827364519283746519"],
    pi_b: [
      ["29104827163549201827364519283746519283", "71635492018273645192837465192837465192"],
      ["54920182736451928374651928374651928374", "18273645192837465192837465192837465192"],
    ],
    pi_c: ["64519283746519283746519283746519283746", "37465192837465192837465192837465192837"],
  },
};

interface OpaqueContextValue {
  walletConnected: boolean;
  isLiveWallet: boolean;
  walletAddress: string;
  connectWallet: () => Promise<void>;
  toggleWallet: () => void;
  refreshOnchainBalances: () => Promise<void>;
  publicBalances: Record<AssetSymbol, number>;
  shieldedBalances: Record<AssetSymbol, number>;
  notes: ShieldedNote[];
  epochId: number;
  epochSecondsLeft: number;
  sealedOrders: SealedOrder[];
  settledBatches: SettledBatch[];
  privateTrades: PrivateTrade[];
  attestations: Record<string, TrackRecordAttestation>;
  portfolioStats: {
    startingEquity: number;
    totalPnlUsd: number;
    returnPct: number;
    maxConcentrationPct: number;
    restrictedHits: number;
  };
  faucetMint: (symbol: AssetSymbol) => void;
  depositShielded: (symbol: AssetSymbol, amount: number) => ShieldedNote | null;
  withdrawShielded: (noteId: string) => ShieldedNote | null;
  submitSealedOrder: (params: {
    symbol: Exclude<AssetSymbol, "USDC">;
    side: "BUY" | "SELL";
    limitPrice: number;
    quantity: number;
  }) => SealedOrder;
  clearBatchNow: (symbol: Exclude<AssetSymbol, "USDC">) => SettledBatch;
  generateTrackRecordProof: (
    claims: TrackRecordClaims,
    realProof?: {
      id?: string;
      txHash?: string;
      proof: TrackRecordAttestation["groth16Proof"];
      publicSignals: string[];
      portfolioCommitment: string;
      provingMs: number;
    }
  ) => TrackRecordAttestation;
}

const OpaqueContext = createContext<OpaqueContextValue | null>(null);

const STORAGE_KEY = "opaque_attestations_v1";

export function OpaqueProvider({ children }: { children: React.ReactNode }) {
  const [walletConnected, setWalletConnected] = useState(true);
  const [liveAddress, setLiveAddress] = useState<Address | null>(null);
  const walletAddress = liveAddress ?? "0x71C94A2F08B3E61D9A4E";
  const isLiveWallet = liveAddress !== null;

  const [publicBalances, setPublicBalances] = useState<Record<AssetSymbol, number>>({
    USDC: 45000,
    tNVDA: 20,
    tAAPL: 15,
    tTSLA: 10,
    tSPY: 8,
  });

  const [notes, setNotes] = useState<ShieldedNote[]>(INITIAL_NOTES);
  const [epochId, setEpochId] = useState(42);
  const [epochSecondsLeft, setEpochSecondsLeft] = useState(44);
  const [sealedOrders, setSealedOrders] = useState<SealedOrder[]>(INITIAL_SEALED_ORDERS);
  const [settledBatches, setSettledBatches] = useState<SettledBatch[]>(INITIAL_SETTLED_BATCHES);
  const [privateTrades, setPrivateTrades] = useState<PrivateTrade[]>(INITIAL_PRIVATE_TRADES);
  const [attestations, setAttestations] = useState<Record<string, TrackRecordAttestation>>({
    [INITIAL_ATTESTATION.id]: INITIAL_ATTESTATION,
  });

  // Load saved attestations from localStorage so shareable /verify/[id] links persist across reloads
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, TrackRecordAttestation>;
        setAttestations((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Tick batch epoch timer
  useEffect(() => {
    const timer = setInterval(() => {
      setEpochSecondsLeft((s) => (s <= 1 ? 60 : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const shieldedBalances = useMemo(() => {
    const totals: Record<AssetSymbol, number> = {
      USDC: 0,
      tNVDA: 0,
      tAAPL: 0,
      tTSLA: 0,
      tSPY: 0,
    };
    for (const note of notes) {
      if (!note.spent) {
        totals[note.symbol] += note.amount;
      }
    }
    return totals;
  }, [notes]);

  const portfolioStats = useMemo(() => {
    const startingEquity = 42000;
    const totalPnlUsd = privateTrades.reduce((acc, t) => acc + t.pnlUsd, 0);
    const returnPct = Number(((totalPnlUsd / startingEquity) * 100).toFixed(2));
    const maxConcentrationBps = privateTrades.reduce(
      (max, t) => Math.max(max, t.maxWeightBps),
      0
    );
    return {
      startingEquity,
      totalPnlUsd,
      returnPct,
      maxConcentrationPct: Number((maxConcentrationBps / 100).toFixed(2)),
      restrictedHits: 0,
    };
  }, [privateTrades]);

  const refreshOnchainBalances = async (addrOverride?: Address) => {
    const target = addrOverride ?? liveAddress;
    if (!target) return;
    try {
      const live = await fetchOnchainBalances(target);
      setPublicBalances(live);
    } catch {
      // keep current balances if RPC fails
    }
  };

  const connectWallet = async () => {
    try {
      const addr = await connectInjectedWallet();
      if (addr) {
        setLiveAddress(addr);
        setWalletConnected(true);
        void refreshOnchainBalances(addr);
      } else {
        setWalletConnected((v) => !v);
      }
    } catch {
      setWalletConnected((v) => !v);
    }
  };

  const toggleWallet = () => {
    if (liveAddress) {
      setLiveAddress(null);
    } else {
      void connectWallet();
    }
  };

  const faucetMint = (symbol: AssetSymbol) => {
    const mintAmount = symbol === "USDC" ? 50000 : 25;
    setPublicBalances((prev) => ({
      ...prev,
      [symbol]: prev[symbol] + mintAmount,
    }));
  };

  const depositShielded = (symbol: AssetSymbol, amount: number): ShieldedNote | null => {
    if (amount <= 0 || publicBalances[symbol] < amount) return null;
    const newNote: ShieldedNote = {
      id: `note_${Date.now().toString(36)}`,
      symbol,
      amount,
      commitment: randomHex(32),
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      spent: false,
    };
    setPublicBalances((prev) => ({
      ...prev,
      [symbol]: Number((prev[symbol] - amount).toFixed(4)),
    }));
    setNotes((prev) => [newNote, ...prev]);
    return newNote;
  };

  const withdrawShielded = (noteId: string): ShieldedNote | null => {
    const target = notes.find((n) => n.id === noteId && !n.spent);
    if (!target) return null;
    const nullifier = randomHex(32);
    const updated: ShieldedNote = { ...target, spent: true, nullifier };
    setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
    setPublicBalances((prev) => ({
      ...prev,
      [target.symbol]: Number((prev[target.symbol] + target.amount).toFixed(4)),
    }));
    return updated;
  };

  const submitSealedOrder: OpaqueContextValue["submitSealedOrder"] = ({
    symbol,
    side,
    limitPrice,
    quantity,
  }) => {
    const order: SealedOrder = {
      id: `ord_${Date.now().toString(36)}`,
      epochId,
      symbol,
      ciphertextHandle: `${randomHex(8)}...euint256`,
      submittedAt: new Date().toTimeString().slice(0, 8),
      isMine: true,
      localSide: side,
      localPrice: limitPrice,
      localQty: quantity,
    };
    setSealedOrders((prev) => [order, ...prev]);
    return order;
  };

  const clearBatchNow = (symbol: Exclude<AssetSymbol, "USDC">): SettledBatch => {
    const ordersInBatch = sealedOrders.filter((o) => o.symbol === symbol);
    const myOrders = ordersInBatch.filter((o) => o.isMine);
    const market = MARKET_ASSETS.find((m) => m.symbol === symbol)!;

    // Settle any of the user's sealed orders into their private trade ledger & shielded notes
    if (myOrders.length > 0) {
      const newTrades: PrivateTrade[] = myOrders.map((o, idx) => {
        const qty = o.localQty ?? 5;
        const price = o.localPrice ?? market.refPrice;
        const notional = Math.round(qty * price);
        const simulatedEdge = Math.round(notional * 0.028);
        return {
          id: `tr_${Date.now().toString(36)}_${idx}`,
          date: new Date().toISOString().slice(0, 10),
          symbol,
          side: o.localSide ?? "BUY",
          entryPrice: price,
          exitPrice: Number((price * 1.028).toFixed(2)),
          notionalUsd: notional,
          pnlUsd: simulatedEdge,
          maxWeightBps: Math.min(950, Math.max(320, Math.round((notional / 220000) * 10000))),
          noteCommitment: `${randomHex(2)}...${randomHex(2).slice(2)}`,
        };
      });
      setPrivateTrades((prev) => [...newTrades, ...prev]);

      // Credit new shielded note for buys
      const newNotes: ShieldedNote[] = myOrders
        .filter((o) => o.localSide === "BUY" && (o.localQty ?? 0) > 0)
        .map((o, idx) => ({
          id: `note_fill_${Date.now().toString(36)}_${idx}`,
          symbol,
          amount: o.localQty ?? 1,
          commitment: randomHex(32),
          createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
          spent: false,
        }));
      if (newNotes.length > 0) {
        setNotes((prev) => [...newNotes, ...prev]);
      }
    }

    const clearedBatch: SettledBatch = {
      epochId,
      symbol,
      orderCount: Math.max(ordersInBatch.length, 4),
      settlementRoot: randomHex(32),
      txHash: randomHex(32),
      clearedAt: new Date().toTimeString().slice(0, 8),
      proofVerified: true,
    };

    const nextEpoch = epochId + 1;
    setEpochId(nextEpoch);
    setEpochSecondsLeft(60);
    setSettledBatches((prev) => [clearedBatch, ...prev]);
    // Replace cleared orders for this symbol with 2 fresh anonymous counterparty sealed ciphertexts
    setSealedOrders((prev) => [
      ...prev.filter((o) => o.symbol !== symbol),
      {
        id: `ord_${Date.now().toString(36)}_a`,
        epochId: nextEpoch,
        symbol,
        ciphertextHandle: `${randomHex(8)}...euint256`,
        submittedAt: new Date().toTimeString().slice(0, 8),
        isMine: false,
      },
      {
        id: `ord_${Date.now().toString(36)}_b`,
        epochId: nextEpoch,
        symbol,
        ciphertextHandle: `${randomHex(8)}...euint256`,
        submittedAt: new Date().toTimeString().slice(0, 8),
        isMine: false,
      },
    ]);

    return clearedBatch;
  };

  const generateTrackRecordProof: OpaqueContextValue["generateTrackRecordProof"] = (
    claims,
    realProof
  ) => {
    const id = realProof?.id ?? `op_${randomHex(4).slice(2)}`;
    const att: TrackRecordAttestation = {
      id,
      createdAt: `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
      traderCommitment: realProof?.portfolioCommitment ?? randomHex(32),
      tradeCount: privateTrades.length,
      claims,
      verifiedOnBase: true,
      txHash: realProof?.txHash ?? randomHex(32),
      proofHash: randomHex(32),
      provingMs: realProof?.provingMs ?? 680 + Math.floor(Math.random() * 340),
      publicSignals: realProof?.publicSignals ?? [
        randomFieldElement(),
        String(Math.round(claims.minReturnPct * 100)),
        String(Math.round(claims.maxConcentrationPct * 100)),
        "480",
      ],
      groth16Proof: realProof?.proof ?? {
        protocol: "groth16",
        curve: "bn128",
        pi_a: [randomFieldElement(), randomFieldElement()],
        pi_b: [
          [randomFieldElement(), randomFieldElement()],
          [randomFieldElement(), randomFieldElement()],
        ],
        pi_c: [randomFieldElement(), randomFieldElement()],
      },
    };
    setAttestations((prev) => {
      const next = { ...prev, [id]: att };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    return att;
  };

  return (
    <OpaqueContext.Provider
      value={{
        walletConnected,
        isLiveWallet,
        walletAddress,
        connectWallet,
        toggleWallet,
        refreshOnchainBalances: () => refreshOnchainBalances(),
        publicBalances,
        shieldedBalances,
        notes,
        epochId,
        epochSecondsLeft,
        sealedOrders,
        settledBatches,
        privateTrades,
        attestations,
        portfolioStats,
        faucetMint,
        depositShielded,
        withdrawShielded,
        submitSealedOrder,
        clearBatchNow,
        generateTrackRecordProof,
      }}
    >
      {children}
    </OpaqueContext.Provider>
  );
}

export function useOpaque() {
  const ctx = useContext(OpaqueContext);
  if (!ctx) throw new Error("useOpaque must be used within OpaqueProvider");
  return ctx;
}
