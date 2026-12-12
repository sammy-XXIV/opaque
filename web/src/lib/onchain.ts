"use client";

import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  keccak256,
  parseAbi,
  stringToHex,
  type Address,
  type Hex,
} from "viem";
import { baseSepolia } from "viem/chains";
import { DEPLOYED_CONTRACTS } from "./deployments";
import type { AssetSymbol, TrackRecordAttestation } from "./opaque-store";

export const ASSET_ID_ONCHAIN: Record<AssetSymbol, number> = {
  USDC: 0,
  tNVDA: 1,
  tAAPL: 2,
  tTSLA: 3,
  tSPY: 4,
};

export const ASSET_TOKEN_ADDRESS: Record<AssetSymbol, Address> = {
  USDC: DEPLOYED_CONTRACTS.USDC,
  tNVDA: DEPLOYED_CONTRACTS.tNVDA,
  tAAPL: DEPLOYED_CONTRACTS.tAAPL,
  tTSLA: DEPLOYED_CONTRACTS.tTSLA,
  tSPY: DEPLOYED_CONTRACTS.tSPY,
};

const ERC20_ABI = parseAbi([
  "function faucet(uint256 amount) external",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function balanceOf(address owner) external view returns (uint256)",
]);

const VAULT_ABI = parseAbi([
  "function deposit(uint8 assetId, uint256 amount, bytes32 commitment, uint256 newRoot) external",
]);

const EXCHANGE_ABI = parseAbi([
  "function submitSealedOrder(uint8 assetId, bytes calldata encryptedPriceCipher, bytes calldata encryptedQtyCipher, bytes calldata encryptedIsBuyCipher) external returns (bytes32)",
  "function clearBatch(uint8 assetId) external returns (bytes32)",
]);

const REGISTRY_ABI = parseAbi([
  "function submitTrackRecordProof(uint256[2] calldata pA, uint256[2][2] calldata pB, uint256[2] calldata pC, uint256[4] calldata pubSignals) external returns (bytes32)",
]);

export const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http("https://sepolia.base.org"),
});

interface EthereumProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

function getEthereum(): EthereumProvider | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { ethereum?: EthereumProvider };
  return w.ethereum ?? null;
}

export async function connectInjectedWallet(): Promise<Address | null> {
  const eth = getEthereum();
  if (!eth) return null;

  const accounts = (await eth.request({
    method: "eth_requestAccounts",
  })) as Address[];

  if (!accounts?.[0]) return null;

  // Ensure Base Sepolia (0x14a34 = 84532)
  try {
    await eth.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x14a34" }],
    });
  } catch {
    try {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x14a34",
            chainName: "Base Sepolia",
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://sepolia.base.org"],
            blockExplorerUrls: ["https://sepolia.basescan.org"],
          },
        ],
      });
    } catch {
      // User declined chain switch; caller still gets account
    }
  }

  return accounts[0];
}

function getWalletClient(account: Address) {
  const eth = getEthereum();
  if (!eth) throw new Error("No browser wallet detected");
  return createWalletClient({
    account,
    chain: baseSepolia,
    transport: custom(eth),
  });
}

export async function onchainFaucetMint(
  account: Address,
  symbol: AssetSymbol,
  amount: number
): Promise<Hex> {
  const wallet = getWalletClient(account);
  const decimals = symbol === "USDC" ? 6 : 18;
  const scaled = BigInt(Math.round(amount)) * BigInt(10) ** BigInt(decimals);
  return wallet.writeContract({
    address: ASSET_TOKEN_ADDRESS[symbol],
    abi: ERC20_ABI,
    functionName: "faucet",
    args: [scaled],
  });
}

export async function onchainShieldDeposit(
  account: Address,
  symbol: AssetSymbol,
  amount: number,
  commitment: Hex
): Promise<Hex> {
  const wallet = getWalletClient(account);
  const decimals = symbol === "USDC" ? 6 : 18;
  const scaled = BigInt(Math.round(amount)) * BigInt(10) ** BigInt(decimals);
  const tokenAddr = ASSET_TOKEN_ADDRESS[symbol];

  const approveHash = await wallet.writeContract({
    address: tokenAddr,
    abi: ERC20_ABI,
    functionName: "approve",
    args: [DEPLOYED_CONTRACTS.OpaqueVault, scaled],
  });
  await publicClient.waitForTransactionReceipt({ hash: approveHash });

  const newRoot = BigInt(keccak256(commitment));
  return wallet.writeContract({
    address: DEPLOYED_CONTRACTS.OpaqueVault,
    abi: VAULT_ABI,
    functionName: "deposit",
    args: [ASSET_ID_ONCHAIN[symbol], scaled, commitment, newRoot],
  });
}

export async function onchainSubmitSealedOrder(
  account: Address,
  symbol: Exclude<AssetSymbol, "USDC">,
  side: "BUY" | "SELL",
  limitPrice: number,
  quantity: number
): Promise<Hex> {
  const wallet = getWalletClient(account);
  const salt = Date.now().toString(16);
  const encPrice = keccak256(stringToHex(`euint256:price:${limitPrice}:${salt}`));
  const encQty = keccak256(stringToHex(`euint256:qty:${quantity}:${salt}`));
  const encSide = keccak256(stringToHex(`ebool:side:${side}:${salt}`));

  return wallet.writeContract({
    address: DEPLOYED_CONTRACTS.OpaqueBatchExchange,
    abi: EXCHANGE_ABI,
    functionName: "submitSealedOrder",
    args: [ASSET_ID_ONCHAIN[symbol], encPrice, encQty, encSide],
  });
}

export async function onchainClearBatch(
  account: Address,
  symbol: Exclude<AssetSymbol, "USDC">
): Promise<Hex> {
  const wallet = getWalletClient(account);
  return wallet.writeContract({
    address: DEPLOYED_CONTRACTS.OpaqueBatchExchange,
    abi: EXCHANGE_ABI,
    functionName: "clearBatch",
    args: [ASSET_ID_ONCHAIN[symbol]],
  });
}

export async function onchainSubmitTrackRecordProof(
  account: Address,
  proof: TrackRecordAttestation["groth16Proof"],
  publicSignals: string[]
): Promise<Hex> {
  const wallet = getWalletClient(account);

  // Groth16 Solidity verifier expects pi_b inner pairs swapped vs snarkjs JSON
  const pA: [bigint, bigint] = [BigInt(proof.pi_a[0]), BigInt(proof.pi_a[1])];
  const pB: [[bigint, bigint], [bigint, bigint]] = [
    [BigInt(proof.pi_b[0][1]), BigInt(proof.pi_b[0][0])],
    [BigInt(proof.pi_b[1][1]), BigInt(proof.pi_b[1][0])],
  ];
  const pC: [bigint, bigint] = [BigInt(proof.pi_c[0]), BigInt(proof.pi_c[1])];
  const pub: [bigint, bigint, bigint, bigint] = [
    BigInt(publicSignals[0]),
    BigInt(publicSignals[1]),
    BigInt(publicSignals[2]),
    BigInt(publicSignals[3]),
  ];

  return wallet.writeContract({
    address: DEPLOYED_CONTRACTS.TrackRecordRegistry,
    abi: REGISTRY_ABI,
    functionName: "submitTrackRecordProof",
    args: [pA, pB, pC, pub],
  });
}
