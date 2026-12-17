import { ClosingStage } from "@/components/site/closing-stage";
import { DeveloperSection } from "@/components/site/developer-section";
import { EscrowCalculator } from "@/components/site/escrow-calculator";
import { HeroStage } from "@/components/site/hero-stage";
import { MotionReveal } from "@/components/site/motion-reveal";
import { ScrollyProof } from "@/components/site/scrolly-proof";
import { SecurityArchitecture } from "@/components/site/security-architecture";
import { TrySettlement } from "@/components/site/try-settlement";
import { UseCasesShowcase } from "@/components/site/use-cases-showcase";
import { BrandMark } from "@/components/ui/marks";

const SOURCES = [
  ["github", "GitHub"],
  ["stripe", "Stripe"],
  ["shopify", "Shopify"],
  ["googleanalytics", "Google Analytics"],
  ["datadog", "Datadog"],
  ["hubspot", "HubSpot"],
] as const;

const FAQ: [string, string][] = [
  [
    "Does ProofPay support both Base Mainnet and Base Sepolia?",
    "Yes. Both networks settle using Circle's official USDC contract (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 on Base Mainnet and 0x036CbD53842c5426634e7929541eC2318f3dCF7e on Base Sepolia). Simulation mode is also available for wallet-free testing.",
  ],
  [
    "Can a payer block payout by opening a dispute right before proof submission?",
    "No. In the hardened ProofPayEscrow contract, a valid Primus zkTLS proof submitted before the deadline still executes settle() immediately, even if the payer opened a dispute.",
  ],
  [
    "Does the worker have to expose private API keys or exact revenue numbers?",
    "Never. Primus zkTLS proves that an HTTPS response from the origin server satisfied the numeric or boolean threshold without revealing OAuth tokens, customer PII, or exact figures to the payer or the chain.",
  ],
  [
    "Can a single proof be replayed across multiple tasks?",
    "No. Each attestation digest is stored in consumedDigests on-chain and cryptographically bound to a specific taskId, conditionHash, and worker wallet address.",
  ],
  [
    "What happens if the deadline passes without a valid proof?",
    "Once the task deadline expires with no settlement, the payer can reclaim the locked USDC cleanly through the contract refund path, or resolve stale disputes via pull-payment claimable balances.",
  ],
  [
    "Who holds custody of funds while a task is active?",
    "Only the ProofPayEscrow smart contract. ProofPay never takes custody of USDC, cannot withdraw user deposits, and cannot modify the verifier snapshot attached to a funded task.",
  ],
  [
    "What happens if an admin upgrades the Primus verifier contract?",
    "Existing funded tasks keep their original taskVerifier address snapshotted at creation time. Upgrades only apply to newly created tasks.",
  ],
  [
    "Can I automate ProofPay escrows from an AI agent or backend service?",
    "Yes. Every workflow in the dashboard is exposed through authenticated REST endpoints backed by EIP-191 wallet sessions and on-chain viem receipt verification.",
  ],
];

export default function Home() {
  return (
    <>
      <HeroStage />

      <section aria-label="Supported zkTLS data sources" className="mx-auto max-w-[1160px] px-5 pb-16">
        <MotionReveal>
          <div className="flex flex-col gap-5 border-y border-line py-7 md:flex-row md:items-center md:justify-between">
            <p className="text-[14.5px] font-medium text-text-2">Verify live outcomes from any HTTPS API</p>
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] font-semibold text-text">
              {SOURCES.map(([id, name]) => (
                <li key={id} className="flex items-center gap-2">
                  <BrandMark id={id} size={17} />
                  <span>{name}</span>
                </li>
              ))}
            </ul>
          </div>
        </MotionReveal>
      </section>

      <ScrollyProof />

      <EscrowCalculator />

      <UseCasesShowcase />

      <section id="simulator" className="mx-auto max-w-[1160px] px-5 py-24">
        <MotionReveal>
          <h2 className="t-h1 text-text">Test the six contract invariants</h2>
          <p className="mt-4 mb-9 max-w-[58ch] text-[17px] leading-[1.6] text-text-2">
            Toggle any failure condition below to inspect how ProofPayEscrow rejects tampered signatures, replayed digests, or mismatched beneficiaries.
          </p>
          <TrySettlement />
        </MotionReveal>
      </section>

      <SecurityArchitecture />

      <DeveloperSection />

      <section id="faq" className="mx-auto max-w-[920px] px-5 py-24">
        <MotionReveal>
          <h2 className="t-h1 mb-9 text-text">Frequently asked questions</h2>
          <div className="grid gap-3.5">
            {FAQ.map(([q, a]) => (
              <details key={q} className="lg-card group rounded-[22px] px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-medium text-text marker:hidden">
                  <span>{q}</span>
                  <span className="text-[22px] leading-none text-text-3 transition-transform duration-200 group-open:rotate-45 group-open:text-light">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-[1.65] text-text-2">{a}</p>
              </details>
            ))}
          </div>
        </MotionReveal>
      </section>

      <ClosingStage />
    </>
  );
}
