"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";

interface Chapter {
  id: string;
  nav: string;
  title: string;
  body: string;
  detail: string;
}

const CHAPTERS: Chapter[] = [
  {
    id: "rule",
    nav: "Define rule",
    title: "Commit the payout rule into an immutable hash",
    body: "Specify the exact HTTPS endpoint, JSON path, and numeric threshold that earns payment. ProofPay ABI-encodes the source URL and condition into a collision-safe keccak256 digest locked into the task.",
    detail: "conditionHash = keccak256(abi.encode(url, attConditions))",
  },
  {
    id: "lock",
    nav: "Lock escrow",
    title: "Seal Circle USDC in non-custodial escrow on Base",
    body: "The payer deposits native Circle USDC into ProofPayEscrow on Base Mainnet or Base Sepolia. Neither the payer nor ProofPay can withdraw funds early while the task window is open.",
    detail: "Base Mainnet 0x8335...2913 · Base Sepolia 0x036C...CF7e",
  },
  {
    id: "prove",
    nav: "Generate zkTLS",
    title: "Prove private API metrics without exposing raw payloads",
    body: "When the work is complete, the worker queries Stripe, GitHub, Shopify, or Analytics over TLS 1.3 with a registered Primus attestor. Raw revenue figures and credentials remain strictly private on the worker device.",
    detail: "TLS 1.3 MPC-TLS attestation · private fields redacted locally",
  },
  {
    id: "verify",
    nav: "Verify on-chain",
    title: "Six contract invariants verify the attestation atomically",
    body: "ProofPayEscrow recovers the attestor ECDSA signature, checks the Primus registry snapshot locked at task creation, confirms task binding and replay protection, and validates the active time window.",
    detail: "ECDSA signer · registry snapshot · replay guard · deadline check",
  },
  {
    id: "settle",
    nav: "Release USDC",
    title: "Funds settle directly to the worker wallet in one transaction",
    body: "As soon as all six checks pass, Circle USDC transfers straight from the escrow vault to the worker address. Even if a payer opens a dispute before the deadline, a valid proof still settles immediately.",
    detail: "Atomic ERC-20 transfer · dispute-resilient before deadline",
  },
];

function StageVisual({ active }: { active: number }) {
  const reduced = useReducedMotion();

  if (active === 0) {
    return (
      <div className="flex h-full flex-col justify-between p-7 sm:p-9">
        <div className="grid gap-3">
          <div className="rounded-2xl border border-line bg-ground/60 p-4 backdrop-blur-md">
            <div className="text-[13px] font-medium text-text-3">Target HTTPS source</div>
            <div className="mono mt-1.5 text-[14px] text-text">https://api.stripe.com/v1/balance_transactions</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-ground/60 p-4 backdrop-blur-md">
              <div className="text-[13px] font-medium text-text-3">JSON field</div>
              <div className="mono mt-1.5 text-[14px] text-text">$.net_revenue_cents</div>
            </div>
            <div className="rounded-2xl border border-line bg-ground/60 p-4 backdrop-blur-md">
              <div className="text-[13px] font-medium text-text-3">Threshold</div>
              <div className="mono mt-1.5 text-[14px] text-light-text">&gt;= 500000</div>
            </div>
          </div>
        </div>

        <svg viewBox="0 0 420 76" className="my-2 w-full" aria-hidden>
          <motion.path
            d="M 40 8 C 40 42, 210 24, 210 66 M 380 8 C 380 42, 210 24, 210 66"
            fill="none"
            stroke="var(--light)"
            strokeWidth="1.75"
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0, opacity: 0.25 }}
            animate={{ pathLength: 1, opacity: 0.9 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />
          <circle cx="210" cy="66" r="5" fill="var(--light)" />
        </svg>

        <div className="rounded-2xl border border-light/30 bg-light-quiet p-4">
          <div className="text-[13px] font-medium text-light-text">Bound ABI condition digest</div>
          <div className="mono mt-1.5 break-all text-[13.5px] text-text">
            0x9f3c7e41b8a204d9e6c15f0b3a8d2c7e1f4a6b90c3d5e7f1a2b4c6d8e0f1a9c2
          </div>
        </div>
      </div>
    );
  }

  if (active === 1) {
    return (
      <div className="flex h-full flex-col items-center justify-between p-7 sm:p-9">
        <div className="relative flex w-full flex-1 items-center justify-center">
          {[0, 1, 2].map((layer) => (
            <motion.div
              key={layer}
              initial={reduced ? false : { y: 24 + layer * 10, opacity: 0 }}
              animate={{ y: (layer - 1) * 34, opacity: 1 }}
              transition={{ duration: 0.55, delay: layer * 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="absolute h-28 w-64 rounded-[24px] border border-line-strong sm:w-72"
              style={{
                transform: "perspective(800px) rotateX(56deg) rotateZ(-26deg)",
                background:
                  layer === 1
                    ? "linear-gradient(135deg, rgba(253,76,0,0.42), rgba(255,140,80,0.16))"
                    : "var(--lg-fill-strong)",
                boxShadow: "var(--lg-shadow)",
              }}
            />
          ))}
          <motion.div
            initial={reduced ? false : { scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="relative z-10 rounded-2xl border border-line-strong bg-raised/90 px-5 py-3 text-center backdrop-blur-xl"
          >
            <div className="text-[13px] font-medium text-text-3">Locked escrow balance</div>
            <div className="mt-0.5 text-[22px] font-semibold tabular-nums text-text">2,500.00 USDC</div>
          </motion.div>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 text-[13.5px]">
          <div className="rounded-xl border border-line bg-ground/60 px-4 py-3">
            <div className="text-text-3">Custody</div>
            <div className="mt-0.5 font-medium text-text">Smart contract only</div>
          </div>
          <div className="rounded-xl border border-line bg-ground/60 px-4 py-3">
            <div className="text-text-3">Verifier snapshot</div>
            <div className="mt-0.5 font-medium text-text">Immutable per task</div>
          </div>
        </div>
      </div>
    );
  }

  if (active === 2) {
    return (
      <div className="flex h-full flex-col justify-between p-7 sm:p-9">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-ground/60 p-4">
            <div className="text-[13px] font-medium text-text-3">Private worker session</div>
            <div className="mt-3 grid gap-2 text-[13.5px]">
              <div className="flex items-center justify-between">
                <span className="text-text-2">API Bearer Token</span>
                <span className="mono text-text-3">••••••••</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">Exact Revenue</span>
                <span className="mono text-text-3">$14,820.40</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">Customer Emails</span>
                <span className="mono text-text-3">Redacted</span>
              </div>
            </div>
          </div>

          <motion.div
            initial={reduced ? false : { x: 14, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.14 }}
            className="rounded-2xl border border-light/35 bg-light-quiet p-4"
          >
            <div className="text-[13px] font-medium text-light-text">Signed zkTLS output</div>
            <div className="mt-3 grid gap-2 text-[13.5px]">
              <div className="flex items-center justify-between">
                <span className="text-text-2">Threshold met</span>
                <span className="font-semibold text-ok">True</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">Raw payload leaked</span>
                <span className="font-semibold text-text">0 bytes</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-2">Attestor sig</span>
                <span className="mono text-text">0x4e9b…81c</span>
              </div>
            </div>
          </motion.div>
        </div>

        <svg viewBox="0 0 420 84" className="w-full" aria-hidden>
          <line x1="28" y1="42" x2="392" y2="42" stroke="var(--line-strong)" strokeWidth="1.5" strokeDasharray="4 6" />
          <motion.circle
            cx="28"
            cy="42"
            r="6"
            fill="var(--light)"
            animate={reduced ? undefined : { cx: [28, 210, 392] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <rect x="166" y="18" width="88" height="48" rx="14" fill="var(--raised)" stroke="var(--light)" strokeWidth="1.5" />
          <text x="210" y="46" textAnchor="middle" fill="var(--text)" fontSize="12" fontWeight="600">
            Primus TEE
          </text>
        </svg>

        <div className="rounded-xl border border-line bg-ground/60 px-4 py-3 text-[13.5px] text-text-2">
          Worker proves the HTTPS response came from the genuine origin server without handing over API keys or raw account data.
        </div>
      </div>
    );
  }

  if (active === 3) {
    const checks = [
      "ECDSA attestor signature recovered",
      "Signer matches pinned taskVerifier",
      "Condition hash matches task commitment",
      "Attestation digest not previously consumed",
      "Timestamp inside funded to deadline window",
      "Beneficiary address matches task worker",
    ];
    return (
      <div className="flex h-full flex-col justify-between p-7 sm:p-9">
        <div className="grid gap-2.5">
          {checks.map((label, idx) => (
            <motion.div
              key={label}
              initial={reduced ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-between rounded-xl border border-line bg-ground/60 px-4 py-2.5 text-[13.5px]"
            >
              <span className="text-text">{label}</span>
              <span className="font-semibold text-ok">Passed</span>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between p-7 sm:p-9">
      <div className="grid gap-4">
        <div className="rounded-2xl border border-ok/30 bg-ok-quiet p-5">
          <div className="text-[13px] font-medium text-ok">Settlement executed on Base</div>
          <div className="mt-1.5 text-[28px] font-semibold tabular-nums text-text">+2,500.00 USDC</div>
          <div className="mt-2 text-[13.5px] text-text-2">
            Transferred atomically from ProofPayEscrow to the verified worker wallet in a single block.
          </div>
        </div>

        <svg viewBox="0 0 420 90" className="w-full" aria-hidden>
          <motion.path
            d="M 10 64 Q 105 16, 210 48 T 410 34"
            fill="none"
            stroke="var(--light)"
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M 10 74 Q 110 32, 210 58 T 410 46"
            fill="none"
            stroke="var(--ok)"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.0, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[13.5px]">
        <div className="rounded-xl border border-line bg-ground/60 px-4 py-3">
          <div className="text-text-3">Dispute lockup</div>
          <div className="mt-0.5 font-medium text-text">Bypassed by valid proof</div>
        </div>
        <div className="rounded-xl border border-line bg-ground/60 px-4 py-3">
          <div className="text-text-3">Finality</div>
          <div className="mt-0.5 font-medium text-text">~2 seconds on Base</div>
        </div>
      </div>
    </div>
  );
}

export function ScrollyProof() {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start center", "end center"],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });

  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateX = useSpring(useMotionValue(0), { stiffness: 180, damping: 24 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 180, damping: 24 });
  const glareX = useSpring(mx, { stiffness: 200, damping: 28 });
  const glareY = useSpring(my, { stiffness: 200, damping: 28 });
  const glareBg = useMotionTemplate`radial-gradient(520px circle at calc(${glareX} * 100%) calc(${glareY} * 100%), rgba(253, 76, 0, 0.14), transparent 58%)`;

  useEffect(() => {
    const els = stepRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step"));
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0.05 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mx.set(x);
    my.set(y);
    rotateY.set((x - 0.5) * 7);
    rotateX.set((0.5 - y) * 7);
  };

  const handleLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    mx.set(0.5);
    my.set(0.5);
  };

  const jumpTo = (idx: number) => {
    setActive(idx);
    stepRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <section ref={sectionRef} id="how-it-works" className="mx-auto max-w-[1160px] px-5 py-24">
      <div className="mb-14 max-w-[68ch]">
        <h2 className="t-h1 text-text">How cryptographic settlement works</h2>
        <p className="mt-4 text-[17px] leading-[1.6] text-text-2">
          Scroll through the five-stage escrow lifecycle. Every stage below reflects the exact on-chain logic executed by ProofPayEscrow and Primus zkTLS.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Escrow stages"
        className="mb-12 inline-flex flex-wrap items-center gap-1 rounded-full border border-line bg-sunk/70 p-1.5 backdrop-blur-md"
      >
        {CHAPTERS.map((c, idx) => {
          const isCurrent = active === idx;
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={isCurrent}
              type="button"
              onClick={() => jumpTo(idx)}
              className={`relative rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                isCurrent ? "text-on-light" : "text-text-2 hover:text-text"
              }`}
            >
              {isCurrent && (
                <motion.span
                  layoutId="scrolly-chapter-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-light"
                />
              )}
              <span className="relative z-10">{c.nav}</span>
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-12 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative pl-6">
          <div aria-hidden className="absolute top-3 bottom-3 left-0 w-[2px] rounded-full bg-line" />
          <motion.div
            aria-hidden
            style={{ scaleY: smoothProgress, transformOrigin: "top" }}
            className="absolute top-3 bottom-3 left-0 w-[2px] rounded-full bg-light"
          />

          <div className="grid gap-12 lg:gap-28">
            {CHAPTERS.map((c, idx) => {
              const isCurrent = active === idx;
              return (
                <div
                  key={c.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step={idx}
                  onClick={() => setActive(idx)}
                  className={`cursor-pointer rounded-[24px] p-6 transition-opacity duration-200 ${
                    isCurrent ? "lg-card opacity-100" : "opacity-55 hover:opacity-85"
                  }`}
                >
                  <div className="text-[13.5px] font-medium text-light-text">Step {idx + 1} of {CHAPTERS.length}</div>
                  <h3 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-text">{c.title}</h3>
                  <p className="mt-3 text-[15.5px] leading-[1.6] text-text-2">{c.body}</p>
                  <p className="mono mt-4 border-t border-line pt-3 text-[13px] text-text-3">{c.detail}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:sticky lg:top-28">
          <motion.div
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
            style={{
              rotateX,
              rotateY,
              transformPerspective: 1100,
            }}
            className="lg-card relative min-h-[450px] overflow-hidden rounded-[32px]"
          >
            <motion.div
              aria-hidden
              style={{ background: glareBg }}
              className="pointer-events-none absolute inset-0 z-10"
            />
            <div className="flex gap-1.5 px-7 pt-6">
              {CHAPTERS.map((c, idx) => (
                <div key={c.id} className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                  <motion.div
                    className="h-full bg-light"
                    initial={false}
                    animate={{ width: idx <= active ? "100%" : "0%" }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={CHAPTERS[active].id}
                initial={reduced ? false : { opacity: 0, y: 12, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduced ? undefined : { opacity: 0, y: -12, filter: "blur(6px)" }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-20 min-h-[410px]"
              >
                <StageVisual active={active} />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
