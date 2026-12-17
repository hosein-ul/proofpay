import { MotionReveal } from "./motion-reveal";

const GUARANTEES = [
  {
    title: "Immutable verifier snapshot per task",
    body: "When a task is created, ProofPayEscrow snapshots the active Primus verifier address onto the task struct. Admin key rotation or verifier upgrades can never alter settlement rules for already-funded escrows.",
  },
  {
    title: "Dispute-resilient settlement before deadline",
    body: "Opening a dispute cannot freeze a worker who delivers on time. A valid Primus zkTLS proof submitted before the deadline still executes settle() even when the task is in Disputed state.",
  },
  {
    title: "Pull-payment claim on stale splits",
    body: "If a stale disputed task splits funds between payer and worker, balances credit to an internal claimable mapping rather than pushing ERC-20 transfers. A blacklisted USDC address can never DoS the counterparty.",
  },
  {
    title: "Two-step ownership & replay protection",
    body: "Contract administration uses OpenZeppelin Ownable2Step to prevent accidental ownership loss. Every attestation digest is marked consumed on-chain so a single proof can never settle two tasks.",
  },
];

const NETWORKS = [
  {
    network: "Base Mainnet",
    chainId: "8453",
    token: "Circle USDC",
    address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    finality: "~2s L2 block",
  },
  {
    network: "Base Sepolia",
    chainId: "84532",
    token: "Circle Testnet USDC",
    address: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    finality: "~2s L2 block",
  },
];

export function SecurityArchitecture() {
  return (
    <section id="security" className="mx-auto max-w-[1160px] px-5 py-24">
      <MotionReveal>
        <div className="max-w-[66ch]">
          <h2 className="t-h1 text-text">Hardened contract guarantees</h2>
          <p className="mt-4 text-[17px] leading-[1.6] text-text-2">
            ProofPayEscrow is designed so neither payer, worker, nor operator can trap funds or bend settlement rules after funding.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {GUARANTEES.map((g) => (
            <div key={g.title} className="lg-card rounded-[28px] p-7">
              <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-text">{g.title}</h3>
              <p className="mt-3 text-[15.5px] leading-[1.6] text-text-2">{g.body}</p>
            </div>
          ))}
        </div>

        <div className="lg-card mt-10 overflow-hidden rounded-[28px]">
          <div className="border-b border-line px-7 py-5">
            <h3 className="text-[18px] font-semibold text-text">Canonical Circle USDC deployments</h3>
            <p className="mt-1 text-[14.5px] text-text-2">
              Mock tokens are forbidden on Base Mainnet by the Foundry deployment script.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14.5px]">
              <thead>
                <tr className="border-b border-line text-text-3">
                  <th className="px-7 py-3.5 font-medium">Network</th>
                  <th className="px-5 py-3.5 font-medium">Chain ID</th>
                  <th className="px-5 py-3.5 font-medium">Asset</th>
                  <th className="px-5 py-3.5 font-medium">Contract address</th>
                  <th className="px-7 py-3.5 font-medium">Finality</th>
                </tr>
              </thead>
              <tbody>
                {NETWORKS.map((n) => (
                  <tr key={n.chainId} className="border-b border-line last:border-b-0">
                    <td className="px-7 py-4 font-medium text-text">{n.network}</td>
                    <td className="px-5 py-4 tabular-nums text-text-2">{n.chainId}</td>
                    <td className="px-5 py-4 text-text-2">{n.token}</td>
                    <td className="mono px-5 py-4 text-[13.5px] text-text">{n.address}</td>
                    <td className="px-7 py-4 text-text-2">{n.finality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </MotionReveal>
    </section>
  );
}
