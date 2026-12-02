"use client";

import React from "react";

/**
 * Architectural Studio Canvas Background
 * - Light Mode: crisp Apple alabaster neutral (#FBFBFD) with zero visual clutter
 * - Dark Mode: matte studio charcoal black matching the official logo (#1C1C1C)
 *   with ultra-subtle ambient depth so Highlighted Showcase carries the signature neon stage
 */
export function LiquidGlassBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#FBFBFD] transition-colors duration-300 dark:bg-[#1C1C1C]"
    >
      {/* Ultra-restrained Dark Mode ambient vignette (keeps #1C1C1C matte & clean) */}
      <div className="hidden dark:block">
        <div
          className="absolute -top-[18%] left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full opacity-[0.07] blur-[150px]"
          style={{
            background:
              "radial-gradient(circle, var(--neon-color) 0%, transparent 72%)",
          }}
        />
      </div>
    </div>
  );
}
