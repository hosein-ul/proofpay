"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";

function LiquidOpticalCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.48, tx: 0.5, ty: 0.48 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.current.tx = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.current.ty = (e.clientY - rect.top) / Math.max(1, rect.height);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const draw = (time: number) => {
      const t = prefersReduced ? 1.4 : time * 0.00045;
      pointer.current.x += (pointer.current.tx - pointer.current.x) * 0.04;
      pointer.current.y += (pointer.current.ty - pointer.current.y) * 0.04;

      const isLight = document.documentElement.dataset.theme === "light" ||
        (!document.documentElement.dataset.theme && window.matchMedia("(prefers-color-scheme: light)").matches);

      ctx.clearRect(0, 0, w, h);

      // Ambient base atmospheric gradient
      const cx = w * (0.5 + (pointer.current.x - 0.5) * 0.14);
      const cy = h * (0.46 + (pointer.current.y - 0.5) * 0.12);
      const radius = Math.min(w, h) * 0.52;

      const glow = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius * 1.45);
      if (isLight) {
        glow.addColorStop(0, "rgba(253, 76, 0, 0.22)");
        glow.addColorStop(0.42, "rgba(255, 134, 76, 0.11)");
        glow.addColorStop(0.75, "rgba(235, 226, 211, 0.06)");
        glow.addColorStop(1, "rgba(244, 238, 228, 0)");
      } else {
        glow.addColorStop(0, "rgba(253, 76, 0, 0.26)");
        glow.addColorStop(0.38, "rgba(255, 124, 66, 0.10)");
        glow.addColorStop(0.72, "rgba(38, 35, 32, 0.08)");
        glow.addColorStop(1, "rgba(11, 11, 12, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Sculptural multi-ribbon liquid glass torus rings
      const rings = 22;
      const baseR = Math.min(w, h) * 0.27;
      for (let i = 0; i < rings; i++) {
        const p = i / rings;
        const phase = t + p * Math.PI * 2;
        const rx = baseR * (0.76 + 0.34 * Math.sin(phase * 1.15));
        const ry = baseR * (0.42 + 0.22 * Math.cos(phase * 0.85));
        const rot = phase * 0.45 + (pointer.current.x - 0.5) * 0.5;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        ctx.beginPath();
        const steps = 72;
        for (let s = 0; s <= steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const wave = Math.sin(a * 3 + t * 2.2 + p * 4) * (10 + p * 8);
          const x = Math.cos(a) * (rx + wave);
          const y = Math.sin(a) * (ry + wave * 0.55);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const isAccent = i % 4 === 0;
        if (isLight) {
          ctx.strokeStyle = isAccent
            ? `rgba(253, 76, 0, ${0.14 + 0.12 * Math.sin(phase)})`
            : `rgba(16, 16, 16, ${0.045 + 0.035 * Math.cos(phase)})`;
        } else {
          ctx.strokeStyle = isAccent
            ? `rgba(255, 124, 66, ${0.22 + 0.16 * Math.sin(phase)})`
            : `rgba(255, 255, 255, ${0.06 + 0.05 * Math.cos(phase)})`;
        }
        ctx.lineWidth = isAccent ? 1.35 : 0.85;
        ctx.stroke();
        ctx.restore();
      }

      // Specular glass refraction nodes orbiting the proof lattice
      const nodes = 14;
      for (let n = 0; n < nodes; n++) {
        const angle = (n / nodes) * Math.PI * 2 + t * 0.65;
        const orbitX = Math.cos(angle) * baseR * (1.08 + 0.14 * Math.sin(t + n));
        const orbitY = Math.sin(angle) * baseR * 0.58;
        const nx = cx + orbitX;
        const ny = cy + orbitY;
        const r = n % 3 === 0 ? 3.2 : 1.8;

        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fillStyle = n % 3 === 0
          ? "rgba(253, 76, 0, 0.85)"
          : isLight
            ? "rgba(16, 16, 16, 0.25)"
            : "rgba(255, 255, 255, 0.45)";
        ctx.fill();
      }

      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

export function HeroStage() {
  const containerRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const canvasScale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [1, 1.18]);
  const canvasY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 110]);
  const textY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 64]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0.15]);

  return (
    <section
      ref={containerRef}
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-5 pt-28 pb-20"
    >
      <motion.div
        style={{ scale: canvasScale, y: canvasY }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <LiquidOpticalCanvas />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-44"
          style={{
            background: "linear-gradient(180deg, transparent 0%, var(--ground) 100%)",
          }}
        />
      </motion.div>

      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex max-w-[980px] flex-col items-center text-center"
      >
        <motion.h1
          initial={reduced ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="font-semibold tracking-[-0.045em] text-text"
          style={{
            fontSize: "clamp(3.25rem, 7.6vw, 6.75rem)",
            lineHeight: 0.94,
          }}
        >
          Pay when the proof lands.
        </motion.h1>

        <motion.p
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 max-w-[46ch] text-[17px] leading-[1.55] text-text-2 sm:text-[19px]"
        >
          Non-custodial Circle USDC escrow on Base that releases funds automatically when a Primus zkTLS proof verifies the outcome.
        </motion.p>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9"
        >
          <Button variant="primary" size="lg" asChild>
            <Link href="/app">Launch ProofPay</Link>
          </Button>
        </motion.div>
      </motion.div>
    </section>
  );
}
