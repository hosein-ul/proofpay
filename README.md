# ProofPay

Non-custodial **Circle USDC** escrow on **Base Mainnet (8453)** and **Base Sepolia (84532)** that releases funds atomically when a **Primus zkTLS** cryptographic attestation proves the agreed off-chain outcome.

---

## Architecture Overview

ProofPay separates **Live on-chain settlement** from an **isolated Simulation sandbox**:

| Environment | Chain ID | Settlement Asset | Explorer | Isolation |
| --- | --- | --- | --- | --- |
| **Base Mainnet (Live)** | `8453` | Canonical Circle USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`) | [basescan.org](https://basescan.org) | Live mode (`demo = false`) |
| **Base Sepolia (Live Testnet)** | `84532` | Canonical Circle USDC (`0x036CbD53842c5426634e7929541eC2318f3dCF7e`) | [sepolia.basescan.org](https://sepolia.basescan.org) | Live mode (`demo = false`) |
| **Simulation Sandbox** | Local / Off-chain | Synthetic USDC (zero real funds) | N/A | Isolated (`mode = 'simulation'`, `demo = true`) |

- **Live-first default:** The workspace defaults to **Live mode** on `NEXT_PUBLIC_DEFAULT_CHAIN` (`base-sepolia` or `base`). Simulation is strictly an opt-in demo/testing sandbox; simulated tasks, events, attestations, and ledger running balances are excluded from Live accounting.
- **Primus zkTLS handshake:** The server (`src/lib/server/primus.ts`) validates all required Primus, RPC, and escrow contract variables and signs attestation requests using `PRIMUS_APP_SECRET` (never exposed to the client or logs). The worker's browser (`src/lib/client/primus.ts`) runs the TLS session via the Primus browser extension and submits the signed attestation to `ProofPayEscrow.settle()`.
- **EIP-191 wallet authentication:** Every Live mutating route (`/api/tasks`, `/fund`, `/proof/prepare`, `/proof`, `/refund`, `/dispute`, `/resolve`, `/expire`) enforces a verified EIP-191 wallet session (`pp_session` `HttpOnly` cookie backed by stateless HMAC-SHA256 nonces), database-backed fixed-window rate limiting (`rate_limits`), and database-backed `Idempotency-Key` deduplication (`idempotency`).
- **Idempotent on-chain event indexer:** `src/lib/server/indexer.ts` and `/api/indexer/sync` poll and replay `TaskFunded`, `TaskSettled`, `TaskRefunded`, `TaskDisputed`, and `TaskResolved` logs on Base Mainnet and Base Sepolia using `viem`, with confirmation-depth reorg safety (`INDEXER_CONFIRMATIONS`), block-hash reorg detection/rewind, duplicate log deduplication (`indexed_logs`), and automatic Live ledger reconciliation—even if a user closes their browser immediately after signing.
- **Strict nonce-based CSP:** `src/proxy.ts` emits a per-request cryptographic nonce in `Content-Security-Policy` (`script-src 'self' 'nonce-...' 'strict-dynamic'`) without `'unsafe-inline'` in `script-src`, propagating `x-nonce` to `src/app/layout.tsx` for Next.js 16 hydration compatibility.

---

## Smart Contract (`contracts/src/ProofPayEscrow.sol`)

Key security invariants preserved in `ProofPayEscrow.sol`:

1. **Per-task verifier snapshotting:** `taskVerifier` is snapshotted at `createTask()`, so a subsequent `setVerifier()` call by the owner cannot alter verification rules for active escrows.
2. **Signature-independent replay protection:** `consumed[_contentDigest(att)]` hashes the attestation payload fields (excluding signature bytes), preventing replay across tasks or signature-malleability bypasses.
3. **Byte-for-byte binding:** `settle()` verifies `recipient`, `keccak256(url)`, `keccak256(attConditions)`, `keccak256(additionParams)`, `keccak256(data)`, and timestamp window (`fundedAt <= ts <= block.timestamp + MAX_SKEW`, normalizing ms timestamps `> 1e12` to seconds).
4. **Dispute front-running resistance:** `settle()` remains callable while a task is `Disputed` (before deadline), so a payer cannot block a valid cryptographic proof by opening a spurious dispute.
5. **USDC blacklist-safe escape hatch:** After `ARBITER_TIMEOUT` (30 days), `splitStale()` credits pull-payment balances (`claimable[beneficiary]` / `claimable[payer]`) so a Circle USDC blacklisted address cannot trap the counterparty's share; each party withdraws independently via `claim()`.
6. **Staged-rollout exposure caps & multisig ownership:** `setExposureCaps(maxTaskAmount, maxTotalEscrow)` enforces optional per-task and total active escrow caps (`activeEscrowTotal`) without ever blocking `settle()`, `refund()`, `resolve()`, `splitStale()`, or `claim()`. `Ownable2Step` + `contracts/script/Deploy.s.sol` enforce `MULTISIG_OWNER` on Base Mainnet.

---

## Quick Start

### 1. Configure Environment

Copy `.env.example` to `.env.local` and populate all required variables:

```bash
cp .env.example .env.local
```

Required for **Live mode**:
- `DATABASE_URL` (pooled PostgreSQL for production; leave unset locally to use embedded PGlite)
- `NEXT_PUBLIC_DEFAULT_CHAIN` (`base-sepolia` or `base`)
- `NEXT_PUBLIC_BASE_RPC_URL` / `NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL`
- `NEXT_PUBLIC_BASE_ESCROW_ADDRESS` / `NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS`
- `PRIMUS_APP_ID`, `PRIMUS_APP_SECRET`, `PRIMUS_TEMPLATE_ID`, `PRIMUS_ATTESTORS`
- `SESSION_SECRET` (minimum 32 random bytes in production)
- `INDEXER_CRON_SECRET` (protects scheduled calls to `/api/indexer/sync`)

### 2. Run Locally (Node.js >= 20.9)

```bash
npm install
npm run dev
```

### 3. Deploy `ProofPayEscrow` (Foundry)

```bash
cd contracts
forge test -vv

# Base Sepolia deployment
PRIVATE_KEY=... PRIMUS_VERIFIER=... ARBITER=... MULTISIG_OWNER=... \
MAX_TASK_AMOUNT_USDC=5000 MAX_TOTAL_ESCROW_USDC=50000 \
forge script script/Deploy.s.sol:Deploy --rpc-url $NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL --broadcast --verify

# Base Mainnet deployment (requires MULTISIG_OWNER)
PRIVATE_KEY=... PRIMUS_VERIFIER=... ARBITER=... MULTISIG_OWNER=... \
MAX_TASK_AMOUNT_USDC=10000 MAX_TOTAL_ESCROW_USDC=100000 \
forge script script/Deploy.s.sol:Deploy --rpc-url $NEXT_PUBLIC_BASE_RPC_URL --broadcast --verify
```

If exposure caps are initialized during deploy with a separate `MULTISIG_OWNER`, execute `acceptOwnership()` from the Safe multisig to finalize the `Ownable2Step` transfer.

### 4. Verify Live Health & Sync

- `GET /api/health` and `/status` perform live checks for database connectivity, Primus configuration, Base Mainnet & Base Sepolia RPCs, deployed contract bytecode, and indexer checkpoints.
- `POST /api/indexer/sync` (authenticated via `Authorization: Bearer $INDEXER_CRON_SECRET` or a signed-in wallet session) replays confirmed on-chain logs and reconciles the Live ledger.

---

## Audit & Production Readiness Status

This repository has undergone internal architectural and security hardening, **but has NOT yet received an independent third-party smart-contract or cryptographic audit**. Before routing significant real funds on Base Mainnet:

1. Commission an independent external audit of `contracts/src/ProofPayEscrow.sol` and the Primus verifier integration.
2. Provision live Primus Developer Hub credentials (`PRIMUS_APP_ID`, `PRIMUS_APP_SECRET`, `PRIMUS_TEMPLATE_ID`, `PRIMUS_ATTESTORS`) and complete at least one full end-to-end live attestation on Base Sepolia through the Primus browser extension.
3. Deploy `ProofPayEscrow` under a Safe multisig (`MULTISIG_OWNER`) with conservative initial `MAX_TASK_AMOUNT_USDC` and `MAX_TOTAL_ESCROW_USDC` caps.
