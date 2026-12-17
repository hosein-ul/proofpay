export type SupportedChainKey = "base" | "base-sepolia";

export interface ChainProfile {
  key: SupportedChainKey;
  id: number;
  hexId: `0x${string}`;
  name: string;
  shortName: string;
  isTestnet: boolean;
  rpcUrl: string;
  explorerUrl: string;
  usdcAddress: `0x${string}`;
  escrowAddress: `0x${string}` | "";
}

const ETH_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

function sanitizeAddress(raw: string | undefined): `0x${string}` | "" {
  const trimmed = raw?.trim() ?? "";
  return ETH_ADDR_RE.test(trimmed) ? (trimmed as `0x${string}`) : "";
}

export const CHAINS: Record<SupportedChainKey, ChainProfile> = {
  base: {
    key: "base",
    id: 8453,
    hexId: "0x2105",
    name: "Base Mainnet",
    shortName: "Base",
    isTestnet: false,
    rpcUrl: process.env.NEXT_PUBLIC_BASE_RPC_URL?.trim() || "https://mainnet.base.org",
    explorerUrl: "https://basescan.org",
    usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    escrowAddress: sanitizeAddress(process.env.NEXT_PUBLIC_BASE_ESCROW_ADDRESS),
  },
  "base-sepolia": {
    key: "base-sepolia",
    id: 84532,
    hexId: "0x14a34",
    name: "Base Sepolia",
    shortName: "Sepolia",
    isTestnet: true,
    rpcUrl: process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL?.trim() || "https://sepolia.base.org",
    explorerUrl: "https://sepolia.basescan.org",
    usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    escrowAddress: sanitizeAddress(process.env.NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS),
  },
};

export const DEFAULT_CHAIN_KEY: SupportedChainKey =
  process.env.NEXT_PUBLIC_DEFAULT_CHAIN === "base" ? "base" : "base-sepolia";

export const SUPPORTED_CHAIN_KEYS: SupportedChainKey[] = ["base-sepolia", "base"];

export function getChainById(chainId: number): ChainProfile | null {
  if (chainId === 8453) return CHAINS.base;
  if (chainId === 84532) return CHAINS["base-sepolia"];
  return null;
}

export function explorerTxUrl(chainKey: SupportedChainKey, txHash: string): string {
  return `${CHAINS[chainKey].explorerUrl}/tx/${txHash}`;
}

export function explorerAddressUrl(chainKey: SupportedChainKey, address: string): string {
  return `${CHAINS[chainKey].explorerUrl}/address/${address}`;
}

export function validateChainLiveConfig(chainKey: SupportedChainKey): { ok: boolean; missing: string[] } {
  const cfg = CHAINS[chainKey];
  const missing: string[] = [];
  if (!cfg.rpcUrl || !/^https?:\/\//.test(cfg.rpcUrl)) {
    missing.push(chainKey === "base" ? "NEXT_PUBLIC_BASE_RPC_URL" : "NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL");
  }
  if (!cfg.escrowAddress) {
    missing.push(chainKey === "base" ? "NEXT_PUBLIC_BASE_ESCROW_ADDRESS" : "NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS");
  }
  return { ok: missing.length === 0, missing };
}
