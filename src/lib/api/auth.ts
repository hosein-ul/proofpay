import "server-only";
import crypto from "node:crypto";
import { verifyMessage, type Address, type Hex } from "viem";
import { DomainError } from "@/lib/domain/errors";

export const SESSION_COOKIE = "pp_session";
const NONCE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface NonceEntry {
  nonce: string;
  expiresAt: number;
}

const nonces = new Map<string, NonceEntry>();

function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") {
    throw new DomainError("internal", "SESSION_SECRET must be configured in production.", 500);
  }
  return "proofpay-dev-ephemeral-secret-change-in-production";
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", sessionSecret()).update(payloadB64).digest("base64url");
}

export function issueNonce(): string {
  const now = Date.now();
  if (nonces.size > 2000) {
    for (const [k, v] of nonces) if (v.expiresAt < now) nonces.delete(k);
  }
  const nonce = crypto.randomBytes(16).toString("hex");
  nonces.set(nonce, { nonce, expiresAt: now + NONCE_TTL_MS });
  return nonce;
}

export function buildSignInMessage(params: { address: Address; nonce: string; chainId: number; domain?: string }): string {
  const domain = params.domain ?? "ProofPay";
  return [
    `${domain} wants you to sign in with your Ethereum account:`,
    params.address,
    "",
    "Authenticate to manage live ProofPay escrows on Base.",
    `Chain ID: ${params.chainId}`,
    `Nonce: ${params.nonce}`,
  ].join("\n");
}

export interface WalletSession {
  address: Address;
  chainId: number;
  issuedAt: number;
  expiresAt: number;
}

export async function verifyWalletLogin(params: {
  address: Address;
  signature: Hex;
  nonce: string;
  chainId: number;
  domain?: string;
}): Promise<{ session: WalletSession; cookieValue: string }> {
  const entry = nonces.get(params.nonce);
  if (!entry || entry.expiresAt < Date.now()) {
    nonces.delete(params.nonce);
    throw new DomainError("unauthorized", "Sign-in nonce is invalid or expired. Please try again.", 401);
  }
  nonces.delete(params.nonce);

  const message = buildSignInMessage({
    address: params.address,
    nonce: params.nonce,
    chainId: params.chainId,
    domain: params.domain,
  });

  const valid = await verifyMessage({
    address: params.address,
    message,
    signature: params.signature,
  });

  if (!valid) {
    throw new DomainError("unauthorized", "Wallet signature verification failed.", 401);
  }

  const now = Date.now();
  const session: WalletSession = {
    address: params.address.toLowerCase() as Address,
    chainId: params.chainId,
    issuedAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(session)).toString("base64url");
  const sig = signPayload(payloadB64);
  return { session, cookieValue: `${payloadB64}.${sig}` };
}

function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getWalletSession(req: Request): WalletSession | null {
  const cookies = parseCookies(req.headers.get("cookie"));
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  const [payloadB64, sig] = raw.split(".");
  if (!payloadB64 || !sig) return null;

  const expected = signPayload(payloadB64);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const session = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as WalletSession;
    if (!session.address || typeof session.expiresAt !== "number" || session.expiresAt < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionSetCookieHeader(cookieValue: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${encodeURIComponent(cookieValue)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure}`;
}

export function clearSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
