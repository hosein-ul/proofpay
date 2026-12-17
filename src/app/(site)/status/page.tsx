import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { PageHero } from "@/components/site/prose";
import { Chip } from "@/components/ui/chips";
import { runLiveHealthChecks } from "@/lib/server/health";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status",
  description: "Live operational status for ProofPay RPC connectivity, escrow contracts, database, and Primus zkTLS configuration.",
};

export default async function StatusPage() {
  const health = await runLiveHealthChecks();

  return (
    <>
      <PageHero
        title="System status"
        lead={`Live probe executed at ${new Date(health.checkedAt).toUTCString()}. Active mode: ${health.activeMode === "live" ? "Live" : "Simulation sandbox"} (default chain: ${health.defaultChain}).`}
      />

      <section className="mx-auto grid max-w-[920px] gap-6 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="divide-y divide-line overflow-hidden rounded-stage bg-raised shadow-raised">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-[14.5px] font-medium">Database ({health.database.engine === "postgres" ? "PostgreSQL" : "Embedded PGlite"})</p>
              <p className="text-[13px] text-text-2">
                {health.database.ok
                  ? `Connected · ${health.database.latencyMs} ms round-trip · holds live escrows, rate limits, idempotency, and indexer checkpoints`
                  : `Unavailable: ${health.database.error ?? "connection failed"}`}
              </p>
            </div>
            <Chip tone={health.database.ok ? "ok" : "bad"}>{health.database.ok ? "Operational" : "Degraded"}</Chip>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-[14.5px] font-medium">Primus zkTLS attestation service</p>
              <p className="text-[13px] text-text-2">
                {health.primus.ready
                  ? `Configured · ${health.primus.attestorCount} registered attestor address${health.primus.attestorCount === 1 ? "" : "es"}`
                  : `Missing server env vars: ${health.primus.missingVars.join(", ")}${health.primus.invalidAttestorCount ? ` (${health.primus.invalidAttestorCount} invalid attestor address)` : ""}`}
              </p>
            </div>
            <Chip tone={health.primus.ready ? "ok" : "warn"}>{health.primus.ready ? "Configured" : "Config required"}</Chip>
          </div>

          {health.chains.map((c) => {
            const fullyReady = c.rpcReachable && c.rpcChainIdMatches && c.contractDeployed === true;
            const tone = !c.rpcReachable || !c.rpcChainIdMatches ? "bad" : fullyReady ? "ok" : "warn";
            const label = !c.rpcReachable
              ? "RPC unreachable"
              : !c.rpcChainIdMatches
                ? "Chain mismatch"
                : c.contractDeployed === true
                  ? "Live & verified"
                  : c.escrowAddress
                    ? "No contract bytecode"
                    : "Contract env unset";

            return (
              <div key={c.chainKey} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="grid gap-1">
                  <p className="text-[14.5px] font-medium">
                    {c.name} <span className="mono text-[12px] text-text-3">(Chain ID {c.chainId})</span>
                  </p>
                  <p className="text-[13px] text-text-2">
                    {c.rpcReachable
                      ? `RPC OK (${c.rpcLatencyMs} ms) · Head block #${c.latestBlock}${c.indexedBlock ? ` · Indexed #${c.indexedBlock}` : " · Indexer not yet synced"}`
                      : `RPC error: ${c.rpcError ?? "timeout"}`}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-text-3">
                    <a href={c.usdcExplorerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-text hover:underline">
                      Circle USDC on BaseScan <ExternalLink className="size-3" />
                    </a>
                    {c.escrowExplorerUrl ? (
                      <a href={c.escrowExplorerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-light-text hover:underline">
                        Escrow {c.escrowAddress!.slice(0, 6)}…{c.escrowAddress!.slice(-4)} <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span>Escrow contract address not configured</span>
                    )}
                  </div>
                </div>
                <Chip tone={tone}>{label}</Chip>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-[14.5px] font-medium">Simulation sandbox</p>
              <p className="text-[13px] text-text-2">
                Isolated opt-in testing environment using synthetic attestations. Records are strictly separated from Base Mainnet and Base Sepolia accounting.
              </p>
            </div>
            <Chip tone="mute">Isolated sandbox</Chip>
          </div>
        </div>
      </section>
    </>
  );
}
