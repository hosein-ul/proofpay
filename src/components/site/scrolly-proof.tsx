"use client";

import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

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
    image: "/images/hero-liquid-torus.svg",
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
    image: "/images/stage-titanium-vault.svg",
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
    image: "/images/stage-zktls-aperture.svg",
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
    image: "/images/stage-liquid-wave.svg",
  },
] as const;

export function ScrollyProof() {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start center", "end center"],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(30);
  const rotateY = useSpring(rawX, { stiffness: 160, damping: 20 });
  const rotateX = useSpring(rawY, { stiffness: 160, damping: 20 });
  const specular = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22), transparent 60%)`;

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
    <section ref={sectionRef} id="scrolly" className="mx-auto max-w-[1160px] px-5 py-20">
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
              className={cn(
                "relative rounded-full px-3.5 py-1.5 transition-colors",
                active === i ? "text-white" : "text-text-2 hover:text-text",
              )}
            >
              {active === i && (
                <motion.span
                  layoutId="scrolly-active-pill"
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  className="absolute inset-0 rounded-full bg-light shadow-[0_6px_20px_-4px_var(--light-glow)]"
                />
              )}
              <span className="relative z-10">{c.pill}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-10 h-[3px] w-full overflow-hidden rounded-full bg-line">
        <motion.div
          style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
          className="h-full w-full rounded-full bg-gradient-to-r from-light via-[#ff864c] to-ok"
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
        <div className="grid gap-10 lg:gap-24 lg:py-8">
          {CHAPTERS.map((c, i) => {
            const isActive = active === i;
            return (
              <motion.article
                key={c.code}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-step={i}
                onClick={() => setActive(i)}
                animate={{
                  opacity: isActive ? 1 : 0.42,
                  scale: isActive ? 1 : 0.985,
                  y: isActive ? 0 : 8,
                }}
                transition={{ duration: 0.45, ease: EASE }}
                className={cn(
                  "lg-card cursor-pointer p-7 transition-shadow duration-300",
                  isActive && "ring-1 ring-light/45",
                )}
              >
                <p className="mono mb-2 text-[12px] text-light">{c.code}</p>
                <h3 className="t-h3 mb-3 text-[25px]">{c.title}</h3>
                <p className="text-[15px] leading-relaxed text-text-2">{c.body}</p>
                <p className={cn("mono mt-4 rounded-xl px-3.5 py-2.5 text-[12px]", i === 3 ? "bg-ok-quiet text-ok" : "bg-light-quiet text-text")}>
                  {c.snippet}
                </p>
              </motion.article>
            );
          })}
        </div>

        <div className="lg:sticky lg:top-24" style={{ perspective: "1200px" }}>
          <motion.div
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              rawX.set((px - 0.5) * 9);
              rawY.set(-(py - 0.5) * 7);
              glareX.set(px * 100);
              glareY.set(py * 100);
            }}
            onPointerLeave={() => {
              rawX.set(0);
              rawY.set(0);
              glareX.set(50);
              glareY.set(30);
            }}
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="lg-card relative h-[440px] w-full overflow-hidden sm:h-[540px]"
          >
            <AnimatePresence mode="sync">
              <motion.div
                key={current.code}
                initial={{ opacity: 0, scale: 1.07, filter: "blur(8px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                transition={{ duration: 0.65, ease: EASE }}
                className="absolute inset-0"
              >
                <img src={current.image} alt={current.title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent" />
              </motion.div>
            </AnimatePresence>

            <motion.div aria-hidden style={{ background: specular }} className="pointer-events-none absolute inset-0 z-10" />

            <div className="absolute top-4 right-4 left-4 z-20 flex gap-1.5">
              {CHAPTERS.map((c, i) => (
                <div key={c.code} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20 backdrop-blur-md">
                  <motion.div
                    initial={false}
                    animate={{ width: i <= active ? "100%" : "0%" }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className={cn("h-full rounded-full", i === 3 ? "bg-[#2be377]" : "bg-[#fd4c00]")}
                  />
                </div>
              ))}
            </div>

            <div className="absolute inset-x-4 bottom-4 z-20 rounded-2xl bg-[rgba(14,14,16,0.58)] p-4 text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_0_0_0.5px_rgba(255,255,255,0.16)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.code}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.32, ease: EASE }}
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="mono text-[11px] uppercase tracking-[0.12em] text-[#ff864c]">{current.hudTag}</p>
                    <p className="font-[var(--font-display)] mt-0.5 text-[17px] font-bold">{current.hudTitle}</p>
                  </div>
                  <span className={cn("mono shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold", active === 3 ? "bg-ok-quiet text-[#2be377]" : "bg-light-quiet text-[#ff945e]")}>
                    {current.badge}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
