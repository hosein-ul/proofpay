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

export const CHAINS: Record<SupportedChainKey, ChainProfile> = {
  base: {
    key: "base",
    id: 8453,
    hexId: "0x2105",
    name: "Base Mainnet",
    shortName: "Base",
    isTestnet: false,
    rpcUrl: process.env.NEXT_PUBLIC_BASE_RPC_URL ?? "https://mainnet.base.org",
    explorerUrl: "https://basescan.org",
    usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    escrowAddress: (process.env.NEXT_PUBLIC_BASE_ESCROW_ADDRESS as `0x${string}` | undefined) ?? "",
  },
  "base-sepolia": {
    key: "base-sepolia",
    id: 84532,
    hexId: "0x14a34",
    name: "Base Sepolia",
    shortName: "Sepolia",
    isTestnet: true,
    rpcUrl: process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org",
    explorerUrl: "https://sepolia.basescan.org",
    usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    escrowAddress: (process.env.NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS as `0x${string}` | undefined) ?? "",
  },
};

export const DEFAULT_CHAIN_KEY: SupportedChainKey =
  process.env.NEXT_PUBLIC_DEFAULT_CHAIN === "base-sepolia" ? "base-sepolia" : "base";
