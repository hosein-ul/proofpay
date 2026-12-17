"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type NetworkChoice = "base" | "base-sepolia";

export function EscrowCalculator() {
  const [amount, setAmount] = useState(12500);
  const [network, setNetwork] = useState<NetworkChoice>("base");

  const traditionalFee = Math.round(amount * 0.085);
  const escrowFee = Math.round(amount * 0.0325);
  const baseGasUsd = network === "base" ? 0.02 : 0;
  const workerReceivesProofPay = amount;
  const workerReceivesPlatform = amount - traditionalFee;
  const savings = traditionalFee;

  return (
    <section id="economics" className="mx-auto max-w-[1160px] px-5 py-24">
      <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <h2 className="t-h1 text-text">Keep more of every milestone</h2>
          <p className="mt-4 max-w-[54ch] text-[17px] leading-[1.6] text-text-2">
            Traditional freelance platforms and manual escrow agents take 3% to 10% and hold payouts for days. ProofPay settles native Circle USDC directly on Base once the cryptographic proof verifies.
          </p>

          <div className="mt-10 grid gap-8">
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="escrow-amount" className="text-[15px] font-medium text-text">
                  Milestone payout amount
                </label>
                <span className="text-[24px] font-semibold tabular-nums text-text">
                  ${amount.toLocaleString("en-US")} USDC
                </span>
              </div>
              <input
                id="escrow-amount"
                type="range"
                min={500}
                max={100000}
                step={500}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-sunk accent-light"
              />
              <div className="mt-2 flex justify-between text-[13px] tabular-nums text-text-3">
                <span>$500</span>
                <span>$25,000</span>
                <span>$50,000</span>
                <span>$100,000</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <div>
                <div className="text-[15px] font-medium text-text">Settlement network</div>
                <div className="mt-0.5 text-[14px] text-text-2">Canonical Circle USDC on both Base environments</div>
              </div>
              <div role="radiogroup" aria-label="Settlement network" className="inline-flex rounded-full border border-line bg-sunk p-1">
                {([
                  ["base", "Base Mainnet"],
                  ["base-sepolia", "Base Sepolia"],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={network === id}
                    onClick={() => setNetwork(id)}
                    className={`rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-colors duration-200 ${
                      network === id ? "bg-light text-on-light" : "text-text-2 hover:text-text"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lg-card rounded-[32px] p-7 sm:p-9">
          <div className="flex items-baseline justify-between border-b border-line pb-5">
            <div>
              <div className="text-[14px] text-text-2">Worker receives with ProofPay</div>
              <div className="mt-1 text-[34px] font-semibold tabular-nums text-text">
                ${workerReceivesProofPay.toLocaleString("en-US")}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[14px] text-text-2">Saved vs. 8.5% marketplace</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums text-ok">
                +${savings.toLocaleString("en-US")}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 text-[14.5px]">
            <div className="flex items-center justify-between">
              <span className="text-text-2">ProofPay protocol fee</span>
              <span className="font-semibold tabular-nums text-text">$0.00 (0%)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-2">Estimated Base L2 settlement gas</span>
              <span className="font-semibold tabular-nums text-text">
                {network === "base" ? `~$${baseGasUsd.toFixed(2)}` : "$0.00 (testnet)"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-2">Traditional escrow agent (~3.25%)</span>
              <span className="tabular-nums text-text-3">-${escrowFee.toLocaleString("en-US")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-2">Freelance platform payout (net)</span>
              <span className="tabular-nums text-text-3">${workerReceivesPlatform.toLocaleString("en-US")}</span>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="text-text-2">Settlement finality</span>
              <span className="font-semibold text-text">~2 seconds after proof</span>
            </div>
          </div>

          <div className="mt-7">
            <Button variant="primary" size="md" asChild className="w-full">
              <Link href="/app/tasks/new">Create an escrow task</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
