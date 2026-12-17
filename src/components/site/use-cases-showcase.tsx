"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrandMark } from "@/components/ui/marks";

interface UseCase {
  id: string;
  brand: "stripe" | "github" | "shopify" | "googleanalytics" | "datadog" | "hubspot";
  label: string;
  headline: string;
  summary: string;
  endpoint: string;
  condition: string;
  keptPrivate: string[];
  provenOnChain: string;
  typicalPayout: string;
}

const CASES: UseCase[] = [
  {
    id: "revenue",
    brand: "stripe",
    label: "Creator affiliates",
    headline: "Pay growth partners the moment net revenue crosses the target",
    summary: "Eliminate screenshot audits and delayed monthly reconciliations. Partners prove their campaign generated verified Stripe net volume while keeping customer lists and full store turnover confidential.",
    endpoint: "GET https://api.stripe.com/v1/balance_transactions?source=campaign_q4",
    condition: "$.net_volume_usd >= 25000",
    keptPrivate: ["Customer emails & billing addresses", "Total store revenue", "Stripe restricted API key"],
    provenOnChain: "Campaign Q4 net volume met or exceeded $25,000 before deadline",
    typicalPayout: "2,500 USDC",
  },
  {
    id: "bounties",
    brand: "github",
    label: "Engineering bounties",
    headline: "Release open-source and security bounties when the PR merges",
    summary: "Lock contributor rewards on Base before work starts. Once a maintainer merges the pull request and required CI checks pass, the contributor submits a GitHub zkTLS attestation and collects USDC immediately.",
    endpoint: "GET https://api.github.com/repos/org/core/pulls/418",
    condition: "$.merged == true && $.user.login == 'contributor'",
    keptPrivate: ["Private repository source code", "GitHub personal access token", "Internal review comments"],
    provenOnChain: "Pull request #418 merged by authorized repository with passing status",
    typicalPayout: "4,000 USDC",
  },
  {
    id: "commerce",
    brand: "shopify",
    label: "Storefront sprints",
    headline: "Tie agency retainers directly to verified Shopify order volume",
    summary: "Replace subjective agency reporting with verifiable commerce outcomes. Agencies prove that redesigned checkout flows crossed the agreed order count without exposing merchant margins.",
    endpoint: "GET https://store.myshopify.com/admin/api/2026-01/orders/count.json",
    condition: "$.count >= 1200",
    keptPrivate: ["Unit cost & profit margins", "Individual buyer PII", "Admin OAuth token"],
    provenOnChain: "Verified storefront order count reached at least 1,200 fulfilled orders",
    typicalPayout: "6,000 USDC",
  },
  {
    id: "sla",
    brand: "datadog",
    label: "Infrastructure SLAs",
    headline: "Automate uptime bonuses and SLA credits from live telemetry",
    summary: "Infrastructure teams and managed node operators lock monthly SLA guarantees in escrow. At period close, a Datadog SLO proof automatically settles the performance bonus or triggers a refund.",
    endpoint: "GET https://api.datadoghq.com/api/v1/slo/rpc-mainnet/history",
    condition: "$.data.overall.sli_value >= 99.95",
    keptPrivate: ["Internal host topology", "Datadog application key", "Incident logs"],
    provenOnChain: "30-day service level indicator stayed at or above 99.95% uptime",
    typicalPayout: "8,500 USDC",
  },
  {
    id: "pipeline",
    brand: "hubspot",
    label: "B2B commissions",
    headline: "Settle SDR and agency commissions when CRM deals close",
    summary: "External sales partners prove closed-won deal value straight from HubSpot without requiring full CRM admin permissions or waiting for quarterly payroll runs.",
    endpoint: "GET https://api.hubapi.com/crm/v3/objects/deals/992841",
    condition: "$.properties.dealstage == 'closedwon' && $.properties.amount >= 50000",
    keptPrivate: ["Client contact records", "Discount negotiations", "CRM bearer token"],
    provenOnChain: "Deal 992841 reached closed-won status above $50,000 contract value",
    typicalPayout: "5,000 USDC",
  },
];

export function UseCasesShowcase() {
  const [selected, setSelected] = useState(0);
  const reduced = useReducedMotion();
  const current = CASES[selected];

  return (
    <section id="use-cases" className="mx-auto max-w-[1160px] px-5 py-24">
      <div className="mb-10 max-w-[66ch]">
        <h2 className="t-h1 text-text">Built for verifiable off-chain work</h2>
        <p className="mt-4 text-[17px] leading-[1.6] text-text-2">
          Any HTTPS API that reports an outcome can trigger an on-chain USDC settlement. Pick a workflow to inspect what stays private and what gets proven.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Use cases"
        className="mb-10 inline-flex flex-wrap items-center gap-1 rounded-full border border-line bg-sunk/70 p-1.5 backdrop-blur-md"
      >
        {CASES.map((item, idx) => {
          const active = idx === selected;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelected(idx)}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                active ? "text-on-light" : "text-text-2 hover:text-text"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="usecase-tab-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-light"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <BrandMark id={item.brand} size={15} />
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="lg-card grid gap-10 rounded-[32px] p-7 sm:p-10 lg:grid-cols-[1.05fr_0.95fr]"
        >
          <div className="flex flex-col justify-between gap-6">
            <div>
              <h3 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.025em] text-text">
                {current.headline}
              </h3>
              <p className="mt-4 text-[16px] leading-[1.65] text-text-2">{current.summary}</p>
            </div>

            <div className="border-t border-line pt-5">
              <div className="text-[13.5px] font-medium text-text-3">Typical escrow milestone</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-text">{current.typicalPayout}</div>
            </div>
          </div>

          <div className="grid gap-4">
            <div className="rounded-2xl border border-line bg-ground/60 p-4">
              <div className="text-[13px] font-medium text-text-3">Attested HTTPS source</div>
              <div className="mono mt-1.5 break-all text-[13.5px] text-text">{current.endpoint}</div>
              <div className="mt-3 text-[13px] font-medium text-text-3">Threshold rule</div>
              <div className="mono mt-1 text-[13.5px] text-light-text">{current.condition}</div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-ground/60 p-4">
                <div className="text-[13px] font-medium text-text-3">Kept strictly private</div>
                <ul className="mt-2.5 grid gap-1.5 text-[14px] text-text-2">
                  {current.keptPrivate.map((field) => (
                    <li key={field}>{field}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-ok/30 bg-ok-quiet p-4">
                <div className="text-[13px] font-medium text-ok">Proven on Base</div>
                <p className="mt-2.5 text-[14px] leading-[1.55] text-text">{current.provenOnChain}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
