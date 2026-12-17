import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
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
      <section className="relative flex min-h-[95vh] items-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 z-0">
          <Image src="/images/hero-liquid-torus.jpg" alt="Sculpted optical liquid glass torus with Primus vermilion caustics" fill priority className="object-cover object-right" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,9,11,0.92)_0%,rgba(9,9,11,0.62)_48%,rgba(9,9,11,0.08)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(180deg,transparent_0%,var(--ground)_100%)]" />
        </div>

        <div className="relative z-20 mx-auto grid w-full max-w-[1160px] items-end gap-10 px-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="grid gap-6 text-[#f7f4ef]">
            <p className="inline-flex w-fit items-center gap-2.5 rounded-full bg-white/10 px-4 py-1.5 text-[12px] font-medium text-white/85 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.36),0_0_0_0.5px_rgba(255,255,255,0.18)]">
              <span className="mono text-[#ff7c42]">PRIMUS zkTLS</span>
              <span className="opacity-40">/</span>
              <span>Base Mainnet &amp; Base Sepolia · Native USDC</span>
            </p>
            <h1 className="t-display max-w-[11ch]">Pay when it’s <span className="lit-text">proven.</span></h1>
            <p className="max-w-[48ch] text-[17.5px] leading-relaxed text-white/75">
              Lock native Circle USDC against any verifiable off-chain condition. The worker generates a Primus zkTLS attestation. The smart contract checks six invariants and settles in one transaction.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button variant="primary" size="lg" asChild><Link href="/app">Launch Live App <ArrowRight className="size-4" /></Link></Button>
              <Button variant="secondary" size="lg" asChild className="bg-white/10 text-white hover:bg-white/15"><Link href="#scrolly">Explore architecture</Link></Button>
            </div>
          </div>

          <div className="lg-card bg-[linear-gradient(155deg,rgba(255,255,255,0.13)_0%,rgba(16,15,15,0.46)_100%)] p-6 text-[#f7f4ef] sm:p-7">
            <div className="mono mb-5 flex items-center justify-between text-[11px]">
              <span className="rounded-full border border-light/35 bg-light/20 px-2.5 py-0.5 text-[#ff8a52]">BASE MAINNET &amp; SEPOLIA</span>
              <span className="text-white/55">Chain 8453 / 84532</span>
            </div>
            <p className="text-[12.5px] text-white/60">Non-custodial USDC escrow</p>
            <p className="num font-[var(--font-display)] text-[38px] font-bold leading-none">2,500.00 <span className="font-sans text-[14px] font-normal text-white/55">USDC</span></p>
            <p className="pt-1 text-[13.5px] text-white/75">Releases to Ada when <span className="mono text-[12px] text-white">conversions ≥ 1,200</span></p>
            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-white/15 pt-4 text-[12px]">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
                <p className="text-[11px] text-white/50">Circle USDC</p>
                <p className="mono mt-0.5 text-white">0x8335…2913</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
                <p className="text-[11px] text-white/50">Verifier Snapshot</p>
                <p className="mono mt-0.5 text-[#2be377]">Immutable / Task</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Built on" className="mx-auto max-w-[1160px] px-5 pb-14">
        <div className="lg-card flex flex-col gap-4 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <p className="mono text-[11.5px] uppercase tracking-[0.12em] text-text-3">zkTLS Template Sources</p>
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[14px] font-semibold text-text-2">
            {([["github", "GitHub"], ["stripe", "Stripe"], ["shopify", "Shopify"], ["googleanalytics", "Google Analytics"], ["datadog", "Datadog"], ["hubspot", "HubSpot"]] as const).map(([id, name]) => (
              <li key={id} className="flex items-center gap-2"><BrandMark id={id} size={16} /><span>{name}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <ScrollyProof />

      <section id="simulator" className="mx-auto max-w-[1160px] px-5 py-20">
        <p className="mono mb-2 text-[12px] uppercase tracking-[0.16em] text-light">Contract Invariants</p>
        <h2 className="t-h1 mb-2">Try a settlement</h2>
        <p className="mb-8 max-w-[58ch] text-[16px] text-text-2">The exact six on-chain checks enforced by ProofPayEscrow.</p>
        <TrySettlement />
      </section>

      <section className="mx-auto max-w-[880px] px-5 py-16">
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
      </section>

      <section className="mx-auto max-w-[1160px] px-5 pt-8 pb-24">
        <div className="relative overflow-hidden rounded-[32px] bg-[#0a0a0c] p-8 text-[#f7f4ef] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_0_0_0.5px_rgba(255,255,255,0.16),0_36px_80px_-24px_rgba(0,0,0,0.8)] sm:p-12">
          <Image src="/images/stage-liquid-wave.jpg" alt="" aria-hidden fill className="pointer-events-none object-cover opacity-40" />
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
      </section>
    </>
  );
}
