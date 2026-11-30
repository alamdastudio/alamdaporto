"use client";

import React, { useEffect, useRef } from "react";

/**
 * Animated Apple Liquid Glass Background
 * - Light Mode: airy multi-tone soft aurora mesh
 * - Dark Mode: matte studio charcoal black matching the official logo (#1C1C1C)
 *   with ultra-subtle, restrained customizable neon glow (default Neon Purple #A855F7)
 *   so regular sections stay clean while Showcase carries the richer neon stage!
 */
export function LiquidGlassBackground() {
  const pointerGlowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const animate = () => {
      currentX += (targetX - currentX) * 0.065;
      currentY += (targetY - currentY) * 0.065;
      if (pointerGlowRef.current) {
        pointerGlowRef.current.style.transform = `translate3d(${currentX - 240}px, ${currentY - 240}px, 0)`;
      }
      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-gradient-to-br from-[#EEF4FF] via-[#F7F9FF] to-[#EEF1FF] transition-colors duration-500 dark:from-[#181818] dark:via-[#1C1C1C] dark:to-[#171717]"
    >
      {/* LIGHT MODE AURORA ORBS (Hidden in Dark Mode to keep Dark Mode sleek & neutral #1C1C1C) */}
      <div className="dark:hidden">
        <div className="liquid-orb-1 absolute -left-[12%] -top-[14%] h-[520px] w-[520px] rounded-full bg-sky-400/30 blur-[110px] will-change-transform sm:h-[680px] sm:w-[680px]" />
        <div className="liquid-orb-2 absolute -right-[10%] top-[4%] h-[480px] w-[480px] rounded-full bg-indigo-400/25 blur-[120px] will-change-transform sm:h-[640px] sm:w-[640px]" />
        <div className="liquid-orb-3 absolute -left-[8%] top-[44%] h-[440px] w-[480px] rounded-full bg-cyan-300/30 blur-[115px] will-change-transform sm:h-[580px] sm:w-[620px]" />
        <div className="liquid-orb-4 absolute -bottom-[14%] right-[4%] h-[480px] w-[520px] rounded-full bg-fuchsia-300/25 blur-[125px] will-change-transform sm:h-[640px] sm:w-[680px]" />
        <div className="liquid-ribbon absolute -left-1/4 top-[22%] h-[340px] w-[150%] -rotate-12 bg-gradient-to-r from-transparent via-white/55 to-transparent blur-[85px] will-change-transform" />
      </div>

      {/* DARK MODE ULTRA-SUBTLE CUSTOMIZABLE NEON AMBIENCE (Restrained — Showcase has the main glow) */}
      <div className="hidden dark:block">
        <div
          className="liquid-orb-1 absolute -left-[14%] -top-[16%] h-[480px] w-[480px] rounded-full opacity-[0.12] blur-[140px] will-change-transform sm:h-[620px] sm:w-[620px]"
          style={{
            background:
              "radial-gradient(circle, var(--neon-color) 0%, transparent 70%)",
          }}
        />
        <div
          className="liquid-orb-4 absolute -bottom-[16%] -right-[10%] h-[460px] w-[500px] rounded-full opacity-[0.09] blur-[150px] will-change-transform sm:h-[600px] sm:w-[640px]"
          style={{
            background:
              "radial-gradient(circle, var(--neon-color) 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Smooth Cursor-Following Ambient Halo (Ultra-subtle in Dark Mode) */}
      <div
        ref={pointerGlowRef}
        className="hidden h-[460px] w-[460px] rounded-full opacity-35 blur-[120px] will-change-transform dark:opacity-[0.1] lg:block"
        style={{
          background:
            "radial-gradient(circle, var(--neon-color) 0%, transparent 68%)",
          transform: "translate3d(40vw, 25vh, 0)",
        }}
      />

      {/* Ultra-Fine Optical Grid Sheen */}
      <div
        className="absolute inset-0 opacity-[0.025] dark:opacity-[0.03]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }}
      />
    </div>
  );
}
