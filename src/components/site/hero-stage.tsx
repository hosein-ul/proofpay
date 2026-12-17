"use client";

import { ArrowRight } from "lucide-react";
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

const EASE = [0.22, 1, 0.36, 1] as const;

export function HeroStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.14]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.78], [1, 0.2]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(20);

  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 20 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 20 });
  const sheen = useMotionTemplate`radial-gradient(360px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22), transparent 65%)`;

  return (
    <section ref={sectionRef} className="relative flex min-h-[94vh] items-center overflow-hidden pt-28 pb-16">
      <motion.div style={{ y: bgY, scale: bgScale }} className="pointer-events-none absolute inset-0 z-0 will-change-transform">
        <img
          src="/images/hero-liquid-torus.svg"
          alt="Sculpted optical liquid glass torus with Primus vermilion caustics"
          className="h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, color-mix(in srgb, var(--ground) 95%, transparent) 0%, color-mix(in srgb, var(--ground) 72%, transparent) 46%, color-mix(in srgb, var(--ground) 12%, transparent) 100%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-[linear-gradient(180deg,transparent_0%,var(--ground)_100%)]" />
      </motion.div>

      <div className="relative z-20 mx-auto grid w-full max-w-[1160px] items-end gap-10 px-5 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div style={{ y: copyY, opacity: copyOpacity }} className="grid gap-6 text-text">
          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="lg-pill inline-flex w-fit items-center gap-2.5 rounded-full px-4 py-1.5 text-[12px] font-medium text-text"
          >
            <span className="inline-block size-2 animate-pulse rounded-full bg-ok shadow-[0_0_10px_var(--ok)]" />
            <span className="mono text-light">PRIMUS zkTLS</span>
            <span className="opacity-35">/</span>
            <span>Base Mainnet &amp; Base Sepolia · Native USDC</span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.08, ease: EASE }}
            className="t-display max-w-[11ch]"
          >
            Pay when it’s <span className="lit-text">proven.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.16, ease: EASE }}
            className="max-w-[48ch] text-[17.5px] leading-relaxed text-text-2"
          >
            Lock native Circle USDC against any verifiable off-chain condition. The worker generates a Primus zkTLS attestation. The smart contract checks six invariants and settles in one transaction.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease: EASE }}
            className="flex flex-wrap gap-3 pt-2"
          >
            <Button variant="primary" size="lg" asChild>
              <Link href="/app">Launch Live App <ArrowRight className="size-4" /></Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href="#scrolly">Explore architecture</Link>
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          style={{ y: cardY, perspective: 1100 }}
          initial={{ opacity: 0, y: 34, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.22, ease: EASE }}
        >
          <motion.div
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width;
              const py = (e.clientY - r.top) / r.height;
              rawRotateY.set((px - 0.5) * 10);
              rawRotateX.set(-(py - 0.5) * 8);
              glareX.set(px * 100);
              glareY.set(py * 100);
            }}
            onPointerLeave={() => {
              rawRotateX.set(0);
              rawRotateY.set(0);
              glareX.set(50);
              glareY.set(20);
            }}
            className="lg-card relative overflow-hidden p-6 text-text sm:p-7"
          >
            <motion.div aria-hidden style={{ background: sheen }} className="pointer-events-none absolute inset-0" />
            <div className="relative z-10">
              <div className="mono mb-5 flex items-center justify-between text-[11px]">
                <span className="rounded-full border border-light/35 bg-light-quiet px-2.5 py-0.5 text-light-text">BASE MAINNET &amp; SEPOLIA</span>
                <span className="text-text-3">Chain 8453 / 84532</span>
              </div>
              <p className="text-[12.5px] text-text-2">Non-custodial USDC escrow</p>
              <p className="num font-[var(--font-display)] text-[38px] font-bold leading-none">
                2,500.00 <span className="font-sans text-[14px] font-normal text-text-3">USDC</span>
              </p>
              <p className="pt-1 text-[13.5px] text-text-2">
                Releases to Ada when <span className="mono text-[12px] text-text">conversions ≥ 1,200</span>
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2 border-t border-line pt-4 text-[12px]">
                <div className="rounded-2xl border border-line bg-sunk/60 px-3 py-2.5">
                  <p className="text-[11px] text-text-3">Circle USDC</p>
                  <p className="mono mt-0.5 text-text">0x8335…2913</p>
                </div>
                <div className="rounded-2xl border border-line bg-sunk/60 px-3 py-2.5">
                  <p className="text-[11px] text-text-3">Verifier Snapshot</p>
                  <p className="mono mt-0.5 text-ok">Immutable / Task</p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
