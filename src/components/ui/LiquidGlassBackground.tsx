"use client";

import React, { useEffect, useRef } from "react";

/**
 * Animated Apple Liquid Glass Aurora Mesh Background
 * - Pure GPU-composited CSS transforms (60fps, zero layout reflows)
 * - Soft flowing multi-tone aurora orbs & diagonal light ribbon that visibly refract
 *   behind all Liquid Glass islands, cards, docks, and modals in both Light & Dark themes
 * - Subtle, fluid cursor-following ambient light halo on desktop
 */
export function LiquidGlassBackground() {
  const pointerGlowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Respect reduced motion preference and skip cursor tracking on touch-only devices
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
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-gradient-to-br from-[#EEF4FF] via-[#F7F9FF] to-[#EEF1FF] transition-colors duration-500 dark:from-[#060C1A] dark:via-[#0A1328] dark:to-[#070E20]"
    >
      {/* Orb 1: Luminous Sapphire Blue (Top-Left sweeping orbit) */}
      <div className="liquid-orb-1 absolute -left-[12%] -top-[14%] h-[520px] w-[520px] rounded-full bg-sky-400/35 blur-[110px] will-change-transform dark:bg-[#2997FF]/30 sm:h-[680px] sm:w-[680px]" />

      {/* Orb 2: Aurora Indigo / Violet (Top-Right gliding wave) */}
      <div className="liquid-orb-2 absolute -right-[10%] top-[4%] h-[480px] w-[480px] rounded-full bg-indigo-400/30 blur-[120px] will-change-transform dark:bg-indigo-500/30 sm:h-[640px] sm:w-[640px]" />

      {/* Orb 3: Fresh Cyan / Aqua Mist (Mid-Left flowing across viewport) */}
      <div className="liquid-orb-3 absolute -left-[8%] top-[44%] h-[440px] w-[480px] rounded-full bg-cyan-300/35 blur-[115px] will-change-transform dark:bg-cyan-400/22 sm:h-[580px] sm:w-[620px]" />

      {/* Orb 4: Soft Pearl-Rose / Magenta Accent (Bottom-Right Apple Wallpaper warmth) */}
      <div className="liquid-orb-4 absolute -bottom-[14%] right-[4%] h-[480px] w-[520px] rounded-full bg-fuchsia-300/28 blur-[125px] will-change-transform dark:bg-purple-500/26 sm:h-[640px] sm:w-[680px]" />

      {/* Orb 5: Dynamic Accent Core Glow (Center-Lower breathing orb) */}
      <div
        className="liquid-orb-5 absolute bottom-[12%] left-[28%] h-[400px] w-[480px] rounded-full opacity-25 blur-[130px] will-change-transform dark:opacity-28 sm:h-[520px] sm:w-[620px]"
        style={{
          background:
            "radial-gradient(circle, var(--accent-color) 0%, transparent 70%)",
        }}
      />

      {/* Flowing Diagonal Liquid Light Ribbon */}
      <div className="liquid-ribbon absolute -left-1/4 top-[22%] h-[340px] w-[150%] -rotate-12 bg-gradient-to-r from-transparent via-white/55 to-transparent blur-[85px] will-change-transform dark:via-sky-400/[0.11]" />

      {/* Smooth Cursor-Following Liquid Light Halo (Desktop) */}
      <div
        ref={pointerGlowRef}
        className="hidden h-[480px] w-[480px] rounded-full opacity-45 blur-[110px] will-change-transform dark:opacity-35 lg:block"
        style={{
          background:
            "radial-gradient(circle, rgba(56,189,248,0.34) 0%, rgba(129,140,248,0.18) 42%, transparent 70%)",
          transform: "translate3d(40vw, 25vh, 0)",
        }}
      />

      {/* Ultra-Fine Optical Grid Sheen (gives subtle depth behind glass surfaces) */}
      <div
        className="absolute inset-0 opacity-[0.028] dark:opacity-[0.045]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }}
      />
    </div>
  );
}
