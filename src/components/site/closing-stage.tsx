"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ClosingStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const render = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = reduced ? 1.2 : now * 0.0005;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        const baseY = h * (0.48 + i * 0.075);
        for (let x = 0; x <= w; x += 14) {
          const y = baseY + Math.sin(x * 0.006 + t * 1.4 + i * 0.7) * (18 + i * 4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(253, 76, 0, ${0.26 - i * 0.03})`
          : `rgba(255, 255, 255, ${0.14 - i * 0.015})`;
        ctx.lineWidth = i === 0 ? 2 : 1.1;
        ctx.stroke();
      }
      if (!reduced) raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section className="mx-auto max-w-[1160px] px-5 pt-8 pb-24">
      <div className="relative overflow-hidden rounded-[36px] bg-[#0b0b0c] px-8 py-16 text-[#f7f4ef] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_0_0_0.5px_rgba(255,255,255,0.14),0_36px_80px_-24px_rgba(0,0,0,0.8)] sm:px-14 sm:py-20">
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="relative z-10 mx-auto flex max-w-[680px] flex-col items-center text-center">
          <h2 className="t-h1 text-[#f7f4ef]">Let cryptographic proof settle the bill</h2>
          <p className="mt-4 max-w-[48ch] text-[17px] leading-[1.6] text-white/75">
            Connect your wallet on Base Mainnet or Base Sepolia to create non-custodial Circle USDC escrows, or test the full six-step verifier immediately.
          </p>
          <div className="mt-9">
            <Button variant="primary" size="lg" asChild>
              <Link href="/app">Launch ProofPay</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
