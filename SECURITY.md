# Security Architecture & Disclosure Policy

This document describes ProofPay's security model across **Base Mainnet (8453)**, **Base Sepolia (84532)**, the **Simulation sandbox**, and the web application, and is transparent about what still requires an independent external audit.

---

## 1. Smart Contract Security (`ProofPayEscrow.sol`)

- **Non-custodial escrow:** Funds are held exclusively by `ProofPayEscrow` in canonical Circle USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` on Base Mainnet; `0x036CbD53842c5426634e7929541eC2318f3dCF7e` on Base Sepolia). The owner cannot withdraw escrowed funds.
- **Verifier snapshotting:** `Task.taskVerifier` is snapshotted at `createTask()`. Owner calls to `setVerifier()` only affect future tasks and cannot weaken or alter active escrows.
- **Signature-independent replay protection:** `consumed[_contentDigest(att)]` hashes the attestation's recipient, request fields, data, conditions, timestamp, and `additionParams` without signature bytes, preventing replay across tasks or signature-malleability attacks.
- **Cryptographic field binding:** `settle()` enforces exact equality on `recipient`, `urlHash`, `conditionsHash`, `additionParamsHash`, `dataHash`, and timestamp bounds (`fundedAt <= normalizedTs <= block.timestamp + 5 minutes`, normalizing millisecond timestamps `> 1e12` to seconds).
- **Dispute front-running defense:** `settle()` remains callable while a task is `Disputed` prior to its deadline, preventing a malicious payer from stalling a valid zkTLS payout via a spurious dispute.
- **Circle USDC blacklist protection:** If an arbiter does not resolve a dispute within `ARBITER_TIMEOUT` (30 days), `splitStale()` transitions the task to `Resolved` and credits pull-payment `claimable` balances rather than pushing both transfers in one transaction. Each party claims independently via `claim()`.
- **Staged-rollout exposure caps:** Optional `maxTaskAmount` and `maxTotalEscrow` caps (0 = uncapped) limit new risk during initial Base Mainnet rollout without ever blocking `settle()`, `refund()`, `resolve()`, `splitStale()`, or `claim()`.
- **2-step multisig ownership:** `Ownable2Step` requires explicit `acceptOwnership()` from the target Safe multisig, and `Deploy.s.sol` blocks Base Mainnet deployment without `MULTISIG_OWNER` (unless explicitly overridden) and forbids `MockUSDC` on chain ID `8453`.

---

## 2. Web, API & Primus zkTLS Security

- **EIP-191 wallet authentication (`src/lib/api/auth.ts`):** Live mutating endpoints enforce a verified EIP-191 signature login backed by stateless HMAC-SHA256 nonces (10-minute TTL) and an `HttpOnly; SameSite=Lax; Secure` session cookie (`pp_session`, 24-hour TTL). Production requires `SESSION_SECRET`.
- **Database-backed rate limiting & idempotency:** Every mutating API route uses Postgres/PGlite-backed fixed-window rate limits (`rate_limits` table) and `Idempotency-Key` response caching (`idempotency` table) so protections hold across serverless instances.
- **Secret isolation:** `PRIMUS_APP_SECRET` is strictly server-only (`src/lib/server/primus.ts`), never prefixed with `NEXT_PUBLIC_`, and never emitted in client responses or server logs. Server logs record only safe diagnostic metadata (task ID, template ID, truncated worker address, and condition/param hashes).
- **Fail-loudly Live validation:** Requesting Live mode or signing a Primus attestation without `PRIMUS_APP_ID`, `PRIMUS_APP_SECRET`, `PRIMUS_TEMPLATE_ID`, `PRIMUS_ATTESTORS`, RPC URL, or the chain's escrow contract address fails loudly with HTTP 503 listing the exact missing variable names.
- **On-chain truth & reorg resilience (`src/lib/server/indexer.ts`):** Database state does not rely solely on client-submitted receipts. The `viem` indexer verifies RPC chain IDs (`8453` / `84532`), waits for configurable confirmation depth (`INDEXER_CONFIRMATIONS`), detects block-hash reorgs with lookback rewind, deduplicates logs by `chainId:txHash:logIndex`, and reconciles Live ledger running balances strictly isolated from Simulation data.
- **Strict nonce-based CSP (`src/proxy.ts`):** Every response carries a per-request cryptographic nonce in `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`), removing `'unsafe-inline'` from `script-src` while supporting Next.js 16 hydration (`x-nonce` attached to inline scripts in `src/app/layout.tsx`).
- **Additional headers (`next.config.ts`):** `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.

---

## 3. Known Limitations & Pending External Audit

- **Independent external audit pending:** `ProofPayEscrow.sol`, `Deploy.s.sol`, and the Primus zkTLS verifier integration have been hardened and tested internally, **but have not yet been audited by an independent smart-contract security firm**.
- **Primus attestation trust boundary:** A zkTLS attestation cryptographically proves that a specific HTTPS endpoint returned a response matching the committed rule at the attested timestamp; it does not guarantee the upstream API operator itself is honest.
- **End-to-end Primus extension verification:** Live attestation generation via the Primus browser extension requires real Primus Developer Hub credentials and manual end-to-end execution on Base Sepolia before enabling uncapped Base Mainnet volume.

---

## 4. Reporting a Vulnerability

If you discover a security vulnerability in ProofPay's contracts, zkTLS verification logic, or web API:

1. **Do not** open a public GitHub issue or disclose exploit details publicly.
2. Report privately via GitHub Security Advisories on `hosein-ul/proofpay` with reproduction steps, affected files/commit hash, and impact assessment.
3. Please allow reasonable time for triage, patch verification, and coordinated disclosure before publishing details.
