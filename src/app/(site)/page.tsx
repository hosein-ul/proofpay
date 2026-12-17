import Link from "next/link";
import { HeroStage } from "@/components/site/hero-stage";
import { MotionReveal } from "@/components/site/motion-reveal";
import { ScrollyProof } from "@/components/site/scrolly-proof";
import { TrySettlement } from "@/components/site/try-settlement";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/ui/marks";
import { PRIMUS_DOCS } from "@/lib/config";

const FAQ = [
  ["Does ProofPay support both Base Mainnet and Base Sepolia?", "Yes. Both networks use Circle’s official USDC contract (0x8335…2913 on Base Mainnet and 0x036C…CF7e on Base Sepolia), with Simulation mode available for wallet-free testing."],
  ["Can a payer block payout by disputing right before proof submission?", "No. In the hardened ProofPayEscrow contract, a valid Primus zkTLS proof submitted before the deadline still settles the task even if a dispute was opened."],
  ["Can a proof be reused?", "No. Each proof digest is consumed once on-chain and bound to a single task and worker address."],
];

export default function Home() {
  return (
    <>
      <HeroStage />

      <section aria-label="Built on" className="mx-auto max-w-[1160px] px-5 pb-14">
        <MotionReveal>
          <div className="lg-card flex flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between">
            <p className="mono text-[11.5px] uppercase tracking-[0.12em] text-text-3">zkTLS Template Sources</p>
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[14px] font-semibold text-text-2">
              {([["github", "GitHub"], ["stripe", "Stripe"], ["shopify", "Shopify"], ["googleanalytics", "Google Analytics"], ["datadog", "Datadog"], ["hubspot", "HubSpot"]] as const).map(([id, name]) => (
                <li key={id} className="flex items-center gap-2"><BrandMark id={id} size={16} /><span>{name}</span></li>
              ))}
            </ul>
          </div>
        </MotionReveal>
      </section>

      <ScrollyProof />

      <section id="simulator" className="mx-auto max-w-[1160px] px-5 py-20">
        <MotionReveal>
          <p className="mono mb-2 text-[12px] uppercase tracking-[0.16em] text-light">Contract Invariants</p>
          <h2 className="t-h1 mb-2">Try a settlement</h2>
          <p className="mb-8 max-w-[58ch] text-[16px] text-text-2">The exact six on-chain checks enforced by ProofPayEscrow.</p>
          <TrySettlement />
        </MotionReveal>
      </section>

      <section className="mx-auto max-w-[880px] px-5 py-16">
        <MotionReveal>
          <p className="mono mb-2 text-[12px] uppercase tracking-[0.16em] text-light">FAQ</p>
          <h2 className="t-h1 mb-7">Questions</h2>
          <div className="grid gap-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="lg-card group px-6 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-medium marker:hidden">
                  <span>{q}</span>
                  <span className="text-[20px] leading-none text-text-3 transition-transform duration-200 group-open:rotate-45 group-open:text-light">+</span>
                </summary>
                <p className="mt-2.5 text-[14.5px] text-text-2">{a}</p>
              </details>
            ))}
          </div>
        </MotionReveal>
      </section>

      <section className="mx-auto max-w-[1160px] px-5 pt-8 pb-24">
        <MotionReveal>
          <div className="relative overflow-hidden rounded-[32px] bg-[#0a0a0c] p-8 text-[#f7f4ef] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_0_0.5px_rgba(255,255,255,0.16),0_36px_80px_-24px_rgba(0,0,0,0.8)] sm:p-12">
            <img src="/images/stage-liquid-wave.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45" />
            <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1fr_auto]">
              <div className="grid gap-2.5">
                <h2 className="t-h2">See a task settle itself</h2>
                <p className="max-w-[50ch] text-[15.5px] text-white/75">
                  Connect a wallet on Base Mainnet or Base Sepolia, or test <a className="text-[#ff864c] underline underline-offset-4" href={PRIMUS_DOCS}>Primus zkTLS</a> in Simulation.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" size="lg" asChild><Link href="/app">Launch Live App</Link></Button>
                <Button variant="secondary" size="lg" asChild className="bg-white/10 text-white hover:bg-white/15"><Link href="/developers">API Docs</Link></Button>
              </div>
            </div>
          </div>
        </MotionReveal>
      </section>
    </>
  );
}
