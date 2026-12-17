import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, CheckCircle2, CircleDot, Plus, Timer } from "lucide-react";
import { DashboardHero, Pipeline, TopWorkers } from "@/components/app/dashboard-bits";
import { Onboarding } from "@/components/app/onboarding";
import { LiveFeed, VolumePanel } from "@/components/app/overview-live";
import { Panel } from "@/components/app/page-header";
import { AmountCell, Deadline, WorkerCell } from "@/components/app/task-bits";
import { Kpi } from "@/components/ui/data";
import { StatusChip, Chip } from "@/components/ui/chips";
import { EmptyState } from "@/components/ui/feedback";
import { duration, splitAmount } from "@/lib/format";
import { attentionQueue, getMode, getOverview, listEvents, listTasks, listWorkers, workerStats } from "@/lib/server/repo";
import { conditionText } from "@/lib/domain/condition";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const REASON = { disputed: ["Disputed", "bad"], proof_failed: ["Proof failed", "bad"], expiring: ["Expiring", "warn"], expired: ["Expired", "warn"] } as const;

export default async function OverviewPage() {
  const [o, att, tasks, allTasks, events, workers, mode, stats] = await Promise.all([
    getOverview(30),
    attentionQueue(),
    listTasks({ limit: 8 }),
    listTasks(),
    listEvents(9, { significant: true }),
    listWorkers(),
    getMode(),
    workerStats(),
  ]);
  const isSim = mode === "simulation";
  const wmap = new Map(workers.map((w) => [w.id, w]));
  const set = splitAmount(o.settled30d);
  const pct = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}%`;
  const spark = (k: keyof typeof o.sparks) => o.sparks[k].map((v) => v);

  return (
    <>
      <DashboardHero
        workspace={isSim ? "Northgate Growth" : "ProofPay On-Chain"}
        escrow={o.escrowBalance}
        open={o.openTasks}
        success={o.proofSuccessRate}
        attention={att.length}
        simulation={isSim}
      />

      {isSim && (
        <div className="mt-4">
          <Onboarding />
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Banknote className="size-4" />} label="Funds settled · 30d" delta={isSim ? o.deltas.settled : undefined} deltaLabel={isSim ? pct(o.deltas.settled) : "On-chain"} spark={spark("settled")}>
          {set.whole}
          <span className="text-text-3">{set.dec}</span> <span className="text-[12px] font-medium text-text-3">USDC</span>
        </Kpi>
        <Kpi icon={<CircleDot className="size-4" />} label="Open tasks" delta={isSim ? o.deltas.open : undefined} deltaLabel={isSim ? `${o.deltas.open >= 0 ? "+" : "−"}${Math.abs(o.deltas.open)}` : "Active"} spark={spark("open")} tone="info">
          {o.openTasks}
        </Kpi>
        <Kpi icon={<CheckCircle2 className="size-4" />} label="Proof success rate" delta={isSim ? o.deltas.success : undefined} deltaLabel={isSim ? `${o.deltas.success >= 0 ? "+" : "−"}${Math.abs(o.deltas.success).toFixed(1)} pts` : "Verified"} spark={spark("success")} tone="ok">
          {o.proofSuccessRate > 0 ? o.proofSuccessRate.toFixed(1) : "—"}
          {o.proofSuccessRate > 0 && <span className="text-text-3">%</span>}
        </Kpi>
        <Kpi icon={<Timer className="size-4" />} label="Median time to settle" delta={isSim ? o.deltas.settle : undefined} deltaLabel={isSim ? `${o.deltas.settle >= 0 ? "+" : "−"}${Math.abs(Math.round(o.deltas.settle))} min` : "Live"} good="down" spark={spark("settle")}>
          {o.medianSettleMs > 0 ? duration(o.medianSettleMs) : "—"}
        </Kpi>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Panel flush className="lg:col-span-8">
          <VolumePanel initial={o} />
        </Panel>
        <Panel title="Needs attention" description={att.length ? `${att.length} tasks` : undefined} className="lg:col-span-4" flush bodyClass="px-2 pb-2">
          {att.length === 0 ? (
            <EmptyState
              title={isSim ? "Nothing needs you" : "No live alerts"}
              body={isSim ? "Proofs are flowing and no task is close to its deadline." : "Live escrows on Base Sepolia and Base Mainnet that expire or dispute appear here."}
              className="py-8"
            />
          ) : (
            <ul className="grid grid-cols-[minmax(0,1fr)]">
              {att.map((a) => {
                const [label, tone] = REASON[a.reason];
                const w = wmap.get(a.task.workerId);
                return (
                  <li key={a.task.id}>
                    <Link href={`/app/tasks/${a.task.id}`} className="group flex items-start gap-3 rounded-control px-2.5 py-2.5 hover:bg-lift">
                      <Chip tone={tone} className="mt-0.5 shrink-0">{label}</Chip>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium group-hover:text-light-text">{a.task.title}</span>
                        <span className="block truncate text-[12px] text-text-3">
                          <span className="num">{splitAmount(a.task.amount).whole}{splitAmount(a.task.amount).dec}</span> · {w?.name} · {a.detail}
                        </span>
                      </span>
                      <ArrowRight className="mt-1 size-3.5 text-text-3 opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Panel title="Task pipeline" description="Where every task is right now" className="lg:col-span-7" flush>
          {allTasks.length === 0 ? (
            <EmptyState
              title="No live escrows yet"
              body="Connect your wallet and fund your first Circle USDC escrow on Base Sepolia or Base Mainnet."
              className="py-8"
            />
          ) : (
            <Pipeline tasks={allTasks} />
          )}
        </Panel>
        <Panel title="Top workers" description="By funds earned" className="lg:col-span-5" flush actions={<Link href="/app/workers" className="text-[12.5px] font-medium text-light-text hover:underline">All workers →</Link>}>
          {allTasks.length === 0 ? (
            <EmptyState
              title="No settled payouts yet"
              body="Worker earnings appear here automatically once live zkTLS escrows settle on-chain."
              className="py-8"
            />
          ) : (
            <TopWorkers rows={stats} />
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Panel title="Recent tasks" description="Latest activity first" className="lg:col-span-7" flush actions={<Link href="/app/tasks" className="text-[12.5px] font-medium text-light-text hover:underline">View all →</Link>}>
          {tasks.length === 0 ? (
            <div className="grid justify-items-center gap-3 py-10 text-center">
              <p className="text-[14.5px] font-medium text-text">No live tasks on this network</p>
              <p className="max-w-[40ch] text-[13px] text-text-2">Create a live escrow task to lock real Circle USDC and verify outcomes with Primus zkTLS.</p>
              <Link href="/app/tasks/new" className="inline-flex h-9 items-center gap-2 rounded-control bg-light px-4 text-[13.5px] font-semibold text-on-light">
                <Plus className="size-4" /> Create live escrow
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-[13.5px]">
                <thead>
                  <tr className="text-left text-[12px] text-text-3">
                    <th className="px-4 pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Task</th>
                    <th className="pb-2 font-medium">Worker</th>
                    <th className="pb-2 text-right font-medium">Amount</th>
                    <th className="px-4 pb-2 text-right font-medium">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t) => (
                    <tr key={t.id} className="group border-t border-line transition-colors hover:bg-lift">
                      <td className="h-[var(--row-h)] px-4"><StatusChip state={t.state} /></td>
                      <td className="max-w-[240px]">
                        <Link href={`/app/tasks/${t.id}`} className="block truncate font-medium hover:text-light-text">{t.title}</Link>
                        <span className="block truncate text-[12px] text-text-3">{conditionText(t.condition)}</span>
                      </td>
                      <td><WorkerCell worker={wmap.get(t.workerId)!} compact /></td>
                      <td className="text-right"><AmountCell micro={t.amount} unit={null} /></td>
                      <td className="px-4 text-right"><Deadline iso={t.deadline} state={t.state} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel flush className="lg:col-span-5">
          <LiveFeed initial={events} canDemo={isSim} />
        </Panel>
      </div>
    </>
  );
}
