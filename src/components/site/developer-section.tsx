"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";

const SNIPPETS = [
  {
    id: "solidity",
    label: "Solidity Escrow",
    caption: "ProofPayEscrow.sol enforces all six invariants before releasing USDC.",
    code: `function settle(bytes32 taskId, Attestation calldata att) external nonReentrant {
    Task storage t = tasks[taskId];
    if (t.state != State.Funded && t.state != State.Disputed) revert BadState();
    if (block.timestamp > t.deadline) revert PastDeadline();

    bytes32 digest = IPrimusVerifier(t.taskVerifier).verifyAttestation(att);
    if (consumedDigests[digest]) revert ProofAlreadyUsed();
    if (att.recipient != t.worker) revert WrongBeneficiary();

    bytes32 expected = keccak256(abi.encode(att.request.url, att.attConditions));
    if (expected != t.conditionHash) revert ConditionMismatch();

    consumedDigests[digest] = true;
    t.state = State.Settled;
    IERC20(t.token).safeTransfer(t.worker, t.amount);
    emit TaskSettled(taskId, t.worker, t.amount, digest);
}`,
  },
  {
    id: "zktls",
    label: "Primus zkTLS",
    caption: "Generate a privacy-preserving attestation bound to a specific taskId and worker.",
    code: `import { PrimusZKTLS } from "@primuslabs/zktls-js-sdk";

const primus = new PrimusZKTLS();
await primus.init(process.env.PRIMUS_APP_ID!, process.env.PRIMUS_APP_SECRET!);

const request = primus.generateRequestParams(templateId, workerAddress, {
  attConditions: [{ field: "$.net_volume_usd", op: ">=", value: "25000" }],
  additionParams: JSON.stringify({ taskId, conditionHash }),
});

const signedRequest = await primus.sign(request.toJsonString());`,
  },
  {
    id: "api",
    label: "REST API",
    caption: "Automate escrow creation and live receipt verification from any backend or agent.",
    code: `POST /api/tasks HTTP/1.1
Content-Type: application/json
Cookie: pp_session=<eip191_hmac_session>

{
  "title": "Q4 Stripe campaign milestone",
  "workerAddress": "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  "amountUsdc": "2500.00",
  "chain": "base",
  "sourceUrl": "https://api.stripe.com/v1/balance_transactions",
  "condition": { "field": "$.net_volume_usd", "op": ">=", "value": 25000 },
  "deadline": "2026-12-31T23:59:59Z"
}`,
  },
] as const;

export function DeveloperSection() {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const active = SNIPPETS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="developers" className="mx-auto max-w-[1160px] px-5 py-24">
      <div className="grid items-start gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <h2 className="t-h1 text-text">Integrate verifiable payouts in minutes</h2>
          <p className="mt-4 text-[17px] leading-[1.6] text-text-2">
            Use the web workspace, call the REST API from autonomous agents, or interact directly with ProofPayEscrow on Base Mainnet and Base Sepolia.
          </p>

          <div className="mt-8 grid gap-4 border-t border-line pt-6 text-[15px] text-text-2">
            <p>EIP-191 wallet sign-in with HttpOnly HMAC session cookies protects every state-changing endpoint.</p>
            <p>On-chain receipt verification via viem ensures the server ledger never drifts from Base block state.</p>
          </div>

          <div className="mt-8">
            <Button variant="secondary" size="md" asChild>
              <Link href="/developers">Read developer docs</Link>
            </Button>
          </div>
        </div>

        <div className="lg-card overflow-hidden rounded-[28px]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div role="tablist" aria-label="Code examples" className="inline-flex rounded-full bg-sunk p-1">
              {SNIPPETS.map((s, idx) => {
                const isCurrent = idx === tab;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    onClick={() => {
                      setTab(idx);
                      setCopied(false);
                    }}
                    className={`relative rounded-full px-3.5 py-1.5 text-[13.5px] font-medium transition-colors duration-200 ${
                      isCurrent ? "text-on-light" : "text-text-2 hover:text-text"
                    }`}
                  >
                    {isCurrent && (
                      <motion.span
                        layoutId="dev-code-tab"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-light"
                      />
                    )}
                    <span className="relative z-10">{s.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium text-text-2 transition-colors duration-200 hover:text-text"
            >
              {copied ? "Copied" : "Copy snippet"}
            </button>
          </div>

          <div className="px-6 pt-4 text-[13.5px] text-text-3">{active.caption}</div>
          <pre className="mono overflow-x-auto px-6 pt-3 pb-6 text-[13px] leading-[1.65] text-text">
            <code>{active.code}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
