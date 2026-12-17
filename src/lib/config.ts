import { CHAINS, DEFAULT_CHAIN_KEY, type SupportedChainKey } from "./chains";

/** Central product configuration — multi-chain ready (Base Mainnet + Base Sepolia). */
export const PRODUCT_NAME = "ProofPay";
export const TAGLINE = "Pay when it’s proven.";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export const PRIMUS_DOCS = "https://docs.primuslabs.xyz";

export const DEFAULT_CHAIN: SupportedChainKey = DEFAULT_CHAIN_KEY;
export const CHAIN = {
  id: CHAINS[DEFAULT_CHAIN].id,
  name: CHAINS[DEFAULT_CHAIN].name,
  short: CHAINS[DEFAULT_CHAIN].shortName,
} as const;

export const SECURITY_CONTACT = process.env.NEXT_PUBLIC_SECURITY_EMAIL ?? "security@proofpay.xyz";
export const BETA_LABEL = CHAINS[DEFAULT_CHAIN].isTestnet ? "Base Mainnet & Sepolia" : "Base Mainnet Live";

/** Base URL of the partner API used for zkTLS attestations. Must be publicly reachable over HTTPS for Live proofs. */
export const PARTNER_API_BASE = process.env.NEXT_PUBLIC_PARTNER_API_URL ?? "https://api.proofpay.xyz/partner";
