"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  {
    code: "01 / COMMITMENT",
    pill: "01 Rule",
    title: "Write the rule, snapshot the verifier",
    body: "Pick an HTTPS source and threshold. The rule hash, beneficiary, deadline, and active Primus verifier address are immutably bound to the task at creation—preventing mid-escrow governance changes.",
    snippet: "verifierSnapshot = primusRegistry · id = randomBytes32()",
    hudTag: "STAGE 01 · RULE COMMITMENT",
    hudTitle: "Immutable verifier & rule hash locked at creation",
    badge: "COMMITTED",
    image: "/images/hero-liquid-torus.jpg",
  },
  {
    code: "02 / TITANIUM ESCROW VAULT",
    pill: "02 Vault",
    title: "Lock native Circle USDC on Base",
    body: "The payer funds the contract with canonical Circle USDC on Base Mainnet or Base Sepolia. Even if a party triggers a dispute, a valid cryptographic proof submitted before deadline still settles cleanly.",
    snippet: "token: Circle USDC · pull-payment safe escape hatch",
    hudTag: "STAGE 02 · TITANIUM ESCROW VAULT",
    hudTitle: "Native Circle USDC sealed on Base",
    badge: "FUNDED",
    image: "/images/stage-titanium-vault.jpg",
  },
  {
    code: "03 / PRIMUS zkTLS OPTICS",
    pill: "03 zkTLS",
    title: "Encrypted TLS in, verified truth out",
    body: "The worker runs a live TLS session through the Primus extension. A registered attestor signs the threshold predicate without disclosing raw revenue, API tokens, or customer records.",
    snippet: "disclosed: { conversions_gte_1200: true } · payload redacted",
    hudTag: "STAGE 03 · PRIMUS zkTLS OPTICS",
    hudTitle: "Encrypted TLS attested — raw payload redacted",
    badge: "ATTESTED",
    image: "/images/stage-zktls-aperture.jpg",
  },
  {
    code: "04 / AUTONOMOUS SETTLEMENT",
    pill: "04 Release",
    title: "Fluid payout in one transaction",
    body: "The on-chain verifier validates signature, attestor registry, task binding, replay protection, and time window—then releases USDC straight to the worker wallet.",
    snippet: "SETTLED · 2,500.00 USDC → 0x7a…91c (1 tx on Base)",
    hudTag: "STAGE 04 · AUTONOMOUS SETTLEMENT",
    hudTitle: "Six checks verified — USDC streamed in 1 tx",
    badge: "SETTLED",
    image: "/images/stage-liquid-wave.jpg",
  },
] as const;

export function ScrollyProof() {
  const [active, setActive] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number(e.target.getAttribute("data-step")));
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const current = CHAPTERS[active];

  return (
    <section id="scrolly" className="mx-auto max-w-[1160px] px-5 py-20">
      <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mono mb-2 text-[12px] uppercase tracking-[0.16em] text-light">Scrollytelling Architecture</p>
          <h2 className="t-h1 max-w-[18ch]">Four stages from condition to settlement</h2>
        </div>
        <div className="lg-pill inline-flex flex-wrap gap-1 rounded-full p-1 text-[12px] font-medium">
          {CHAPTERS.map((c, i) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                setActive(i);
                refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className={cn("rounded-full px-3.5 py-1.5 transition", active === i ? "bg-light text-white" : "text-text-2 hover:text-text")}
            >
              {c.pill}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
        <div className="grid gap-10 lg:gap-24 lg:py-8">
          {CHAPTERS.map((c, i) => (
            <article
              key={c.code}
              ref={(el) => { refs.current[i] = el; }}
              data-step={i}
              className={cn("lg-card p-7 transition-[opacity,transform] duration-500", active === i ? "translate-y-0 opacity-100" : "translate-y-2 opacity-35")}
            >
              <p className="mono mb-2 text-[12px] text-light">{c.code}</p>
              <h3 className="t-h3 mb-3 text-[25px]">{c.title}</h3>
              <p className="text-[15px] leading-relaxed text-text-2">{c.body}</p>
              <p className={cn("mono mt-4 rounded-xl px-3.5 py-2.5 text-[12px]", i === 3 ? "bg-ok-quiet text-ok" : "bg-light-quiet text-text")}>{c.snippet}</p>
            </article>
          ))}
        </div>

        <div className="lg:sticky lg:top-24" style={{ perspective: "1200px" }}>
          <div
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 7, y: -((e.clientY - r.top) / r.height - 0.5) * 6 });
            }}
            onPointerLeave={() => setTilt({ x: 0, y: 0 })}
            style={{ transform: `rotateY(${tilt.x.toFixed(2)}deg) rotateX(${tilt.y.toFixed(2)}deg)` }}
            className="lg-card relative h-[440px] w-full overflow-hidden transition-transform duration-300 ease-out sm:h-[540px]"
          >
            {CHAPTERS.map((c, i) => (
              <div key={c.code} className={cn("absolute inset-0 transition-[opacity,transform] duration-700", active === i ? "scale-100 opacity-100" : "pointer-events-none scale-105 opacity-0")}>
                <Image src={c.image} alt={c.title} fill className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              </div>
            ))}
            <div className="absolute inset-x-4 bottom-4 z-20 rounded-2xl bg-[rgba(14,14,16,0.52)] p-4 text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_0_0_0.5px_rgba(255,255,255,0.16)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="mono text-[11px] uppercase tracking-[0.12em] text-[#ff864c]">{current.hudTag}</p>
                  <p className="font-[var(--font-display)] mt-0.5 text-[17px] font-bold">{current.hudTitle}</p>
                </div>
                <span className={cn("mono rounded-full px-3 py-1 text-[11px] font-semibold", active === 3 ? "bg-ok-quiet text-ok" : "bg-light-quiet text-[#ff945e]")}>
                  {current.badge}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
