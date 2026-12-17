"use client";

import { Check, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SimTag } from "@/components/ui/chips";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "lock", title: "Payer locks 2,500.00 USDC", note: "Funds enter escrow; rule and worker address are committed." },
  { id: "prove", title: "Worker proves the number", note: "Primus attestor signs “conversions ≥ 1,200 is true”. Value stays private." },
  { id: "verify", title: "Escrow checks six invariants", note: "Signature, attestor, binding, replay, time window, rule." },
  { id: "pay", title: "Escrow pays the worker", note: "Zero manual approval. Valid math releases the payout." },
];
const CHECKS = ["Signature is valid", "Attestor is registered", "Bound to task and worker", "Not used before", "Inside the time window", "Rule is satisfied"];

export function TrySettlement() {
  const [step, setStep] = useState(-1);
  const [bad, setBad] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (step < 0 || step >= 3) return;
    if (bad && step === 2) return;
    timer.current = setTimeout(() => setStep((s) => s + 1), step === 2 ? 1400 : 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [step, bad]);

  const run = (fail: boolean) => { setBad(fail); setStep(0); };
  const failed = bad && step >= 2;
  const done = step >= 3 && !bad;

  return (
    <div className="lg-card">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-4">
        <SimTag label="Simulation" />
        <p className="text-[13.5px] text-text-2">Zero wallet required. Nothing leaves your browser.</p>
        <span className="flex-1" />
        {step < 0 ? (
          <>
            <Button variant="primary" size="sm" onClick={() => run(false)}><Play className="size-3.5" /> Run settlement</Button>
            <Button variant="secondary" size="sm" onClick={() => run(true)}>Try replayed proof</Button>
          </>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setStep(-1)}><RotateCcw className="size-3.5" /> Reset</Button>
        )}
      </div>
      <div className="grid md:grid-cols-[1.12fr_1fr]">
        <ol className="grid gap-1.5 p-6">
          {STEPS.map((s, i) => {
            const on = step >= i;
            const isBad = failed && i >= 2;
            return (
              <li key={s.id} className="flex gap-3.5 rounded-2xl p-3">
                <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold", isBad ? "bg-bad text-white" : on ? "bg-light text-white" : "bg-sunk text-text-3")}>
                  {(on && !isBad && i < step) || (done && i === 3) ? <Check className="size-3.5" strokeWidth={3} /> : isBad ? "!" : i + 1}
                </span>
                <span className="grid gap-0.5">
                  <span className={cn("text-[14.5px] font-medium", !on && "text-text-3")}>{i === 3 && failed ? "Escrow refuses release" : s.title}</span>
                  <span className="text-[13px] text-text-2">{i === 3 && failed ? "Funds remain locked. Worker may retry before deadline." : s.note}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <div className="border-t border-line bg-sunk/40 p-6 md:border-l md:border-t-0" aria-live="polite">
          <p className="mono mb-4 text-[11.5px] uppercase tracking-[0.12em] text-text-3">Six Verifier Checks</p>
          <ul className="grid gap-2.5">
            {CHECKS.map((c, i) => {
              const shown = step >= 2;
              const fail = bad && i === 3 && shown;
              const pass = shown && !(bad && i >= 3);
              return (
                <li key={c} className={cn("flex items-center gap-2.5 text-[13.5px]", !shown && "text-text-3")}>
                  <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", fail ? "bg-bad-quiet text-bad" : pass ? "bg-ok-quiet text-ok" : "bg-sunk text-text-3")}>
                    {fail ? "×" : pass ? <Check className="size-3" strokeWidth={3} /> : ""}
                  </span>
                  <span>{c}</span>
                  {fail && <span className="mono ml-auto text-[11px] text-bad">REPLAYED</span>}
                </li>
              );
            })}
          </ul>
          <p className="lg-pill mt-5 rounded-2xl px-4 py-3 text-[12.5px] text-text-2">
            {step < 0 ? "Select Run settlement to watch an escrow verify and release." : done ? "Settled. 2,500.00 USDC released in one verifiable transaction." : failed ? "Rejected: digest already consumed — replay blocked." : "Verifying Primus zkTLS proof…"}
          </p>
        </div>
      </div>
    </div>
  );
}
