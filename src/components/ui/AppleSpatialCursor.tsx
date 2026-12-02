"use client";

import React, { useEffect, useRef, useState } from "react";

type CursorTheme = "apple" | "cat_mouse";

function getHourlyCursorTheme(): CursorTheme {
  // Jam genap (00, 02, 04, ...): Apple Spatial Cursor
  // Jam ganjil (01, 03, 05, ...): Kucing ngejar tikus ala Tom & Jerry
  return new Date().getHours() % 2 === 0 ? "apple" : "cat_mouse";
}

/**
 * Dual-Mode Hourly Interactive Cursor
 * - Automatically alternates every hour:
 *   (1) Even hours: Sleek Apple Spatial Cursor (dot + spring halo ring)
 *   (2) Odd hours: Playful Cat chasing Mouse (Tom & Jerry style) with smooth chase physics
 * - Desktop fine-pointer only; disabled on touch devices, text inputs, and prefers-reduced-motion
 */
export function AppleSpatialCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const mouseCharRef = useRef<HTMLDivElement>(null);
  const catCharRef = useRef<HTMLDivElement>(null);

  const [enabled, setEnabled] = useState(false);
  const [theme, setTheme] = useState<CursorTheme>("apple");

  // Sync hourly cursor mode automatically (checks every 30s so it flips cleanly on the hour)
  useEffect(() => {
    setTheme(getHourlyCursorTheme());
    const interval = window.setInterval(() => {
      setTheme(getHourlyCursorTheme());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!isFinePointer || prefersReduced) return;

    setEnabled(true);

    let targetX = -120;
    let targetY = -120;
    let ringX = -120;
    let ringY = -120;

    // Cat chase state (trails behind mouse with playful lag)
    let catX = -160;
    let catY = -160;
    let lastTargetX = -120;
    let mouseFacing = 1; // 1 = right, -1 = left
    let catFacing = 1;

    let visible = false;
    let hoveringInteractive = false;
    let hoveringTextInput = false;
    let pressing = false;
    let rafId = 0;

    const updateInteractiveState = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        hoveringInteractive = false;
        hoveringTextInput = false;
        return;
      }
      hoveringTextInput = Boolean(
        target.closest("input, textarea, select, [contenteditable='true']")
      );
      hoveringInteractive = Boolean(
        target.closest(
          "a, button, [role='button'], summary, label[for], [data-cursor='pointer']"
        )
      );
    };

    const onMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - lastTargetX;
      if (Math.abs(dx) > 1.5) {
        mouseFacing = dx >= 0 ? 1 : -1;
        lastTargetX = e.clientX;
      }

      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        ringX = targetX;
        ringY = targetY;
        catX = targetX - 42;
        catY = targetY + 12;
      }
      updateInteractiveState(e.target);
    };

    const onMouseDown = () => {
      pressing = true;
    };

    const onMouseUp = () => {
      pressing = false;
    };

    const onMouseLeave = () => {
      visible = false;
    };

    const animate = () => {
      const showCursor = visible && !hoveringTextInput;

      // Mode 1: Apple Spatial Cursor physics
      ringX += (targetX - ringX) * 0.16;
      ringY += (targetY - ringY) * 0.16;

      if (dotRef.current) {
        const dotScale = pressing ? 0.7 : hoveringInteractive ? 0.55 : 1;
        dotRef.current.style.opacity = showCursor ? "1" : "0";
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      }

      if (ringRef.current) {
        const ringScale = pressing ? 0.82 : hoveringInteractive ? 1.65 : 1;
        ringRef.current.style.opacity = showCursor
          ? hoveringInteractive
            ? "0.95"
            : "0.55"
          : "0";
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
        ringRef.current.style.borderColor = hoveringInteractive
          ? "var(--accent-color)"
          : "currentColor";
        ringRef.current.style.backgroundColor = hoveringInteractive
          ? "var(--accent-soft)"
          : "transparent";
      }

      // Mode 2: Tom & Jerry Cat-Chasing-Mouse physics
      const distX = targetX - catX;
      const distY = targetY - catY;
      const dist = Math.hypot(distX, distY);

      // Keep a fun small gap (~30px) so the cat chases right behind the mouse without overlapping completely
      const desiredGap = pressing ? 14 : 32;
      if (dist > desiredGap) {
        const chaseFactor = Math.min(0.11, 0.045 + dist * 0.00025);
        const goalX = targetX - (distX / dist) * desiredGap;
        const goalY = targetY - (distY / dist) * desiredGap;
        catX += (goalX - catX) * chaseFactor;
        catY += (goalY - catY) * chaseFactor;
      }

      if (Math.abs(distX) > 2) {
        catFacing = distX >= 0 ? 1 : -1;
      }

      const now = performance.now();
      const isChasingFast = dist > desiredGap + 8;
      const catBounceY = isChasingFast ? Math.sin(now * 0.022) * 3.5 : 0;
      const catTilt = isChasingFast ? catFacing * 7 : 0;
      const mouseBounceY = isChasingFast ? Math.sin(now * 0.028 + 1) * 2 : 0;

      if (mouseCharRef.current) {
        const mScale = pressing ? 0.86 : hoveringInteractive ? 1.15 : 1;
        mouseCharRef.current.style.opacity = showCursor ? "1" : "0";
        mouseCharRef.current.style.transform = `translate3d(${targetX + 14}px, ${
          targetY + 12 + mouseBounceY
        }px, 0) translate(-50%, -50%) scaleX(${mouseFacing}) scale(${mScale})`;
      }

      if (catCharRef.current) {
        const cScale = pressing ? 1.12 : 1;
        catCharRef.current.style.opacity = showCursor ? "1" : "0";
        catCharRef.current.style.transform = `translate3d(${catX}px, ${
          catY + catBounceY
        }px, 0) translate(-50%, -50%) rotate(${catTilt}deg) scaleX(${catFacing}) scale(${cScale})`;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown, { passive: true });
    window.addEventListener("mouseup", onMouseUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] hidden overflow-hidden text-[#1D1D1F] dark:text-white lg:block"
    >
      {theme === "apple" ? (
        <>
          {/* Mode 1: Apple Spatial Cursor */}
          <div
            ref={ringRef}
            className="fixed left-0 top-0 h-9 w-9 rounded-full border-[1.5px] opacity-0 backdrop-blur-[1px] transition-[opacity,background-color,border-color] duration-200 will-change-transform"
            style={{
              boxShadow: "0 0 18px -6px var(--accent-soft)",
            }}
          />
          <div
            ref={dotRef}
            className="fixed left-0 top-0 h-2 w-2 rounded-full opacity-0 transition-opacity duration-150 will-change-transform"
            style={{
              backgroundColor: "var(--accent-color)",
              boxShadow: "0 0 10px var(--accent-color)",
            }}
          />
        </>
      ) : (
        <>
          {/* Mode 2: Kucing ngejar Tikus (Tom & Jerry style) */}
          {/* Kucing (Chaser) */}
          <div
            ref={catCharRef}
            className="fixed left-0 top-0 opacity-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)] transition-opacity duration-200 will-change-transform"
          >
            <svg
              width="38"
              height="30"
              viewBox="0 0 38 30"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Tail */}
              <path
                d="M7 18C3 16 2 11 5 8"
                stroke="#64748B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Body */}
              <ellipse cx="16" cy="20" rx="9" ry="6" fill="#64748B" />
              {/* Belly highlight */}
              <ellipse cx="17" cy="21.5" rx="5.5" ry="3.2" fill="#E2E8F0" />
              {/* Legs */}
              <path
                d="M11 24L9 28M21 24L24 27.5"
                stroke="#475569"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Head */}
              <circle cx="26" cy="13" r="7.5" fill="#64748B" />
              {/* Ears */}
              <path d="M21 8L20 2.5L25 6.5Z" fill="#64748B" />
              <path d="M28 6.5L32.5 2.5L32 8.5Z" fill="#64748B" />
              <path d="M21.4 7L20.8 4L23.8 6.2Z" fill="#FDA4AF" />
              <path d="M28.8 6.4L31.4 4L31.2 7.4Z" fill="#FDA4AF" />
              {/* Muzzle */}
              <ellipse cx="29.5" cy="15.2" rx="4" ry="2.8" fill="#F8FAFC" />
              {/* Eye */}
              <circle cx="28.2" cy="11.6" r="1.4" fill="#FACC15" />
              <circle cx="28.6" cy="11.6" r="0.7" fill="#0F172A" />
              {/* Nose */}
              <circle cx="32.2" cy="14.4" r="1.1" fill="#1E293B" />
              {/* Whiskers */}
              <path
                d="M32 15.5L36.5 14.5M32 16.5L36 17.2"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Tikus (Runner at cursor) */}
          <div
            ref={mouseCharRef}
            className="fixed left-0 top-0 opacity-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.28)] transition-opacity duration-150 will-change-transform"
          >
            <svg
              width="26"
              height="20"
              viewBox="0 0 26 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Long tail */}
              <path
                d="M5 13C2 13 1 10 3 8.5"
                stroke="#F472B6"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Body */}
              <ellipse cx="12.5" cy="12.5" rx="6.5" ry="4.5" fill="#A16207" />
              {/* Belly */}
              <ellipse cx="13" cy="14" rx="4" ry="2.2" fill="#FDE68A" />
              {/* Big Round Ear */}
              <circle cx="15" cy="6.5" r="3.4" fill="#A16207" />
              <circle cx="15.2" cy="6.6" r="2" fill="#FDA4AF" />
              {/* Snout */}
              <ellipse cx="19.5" cy="11.5" rx="3.4" ry="2.6" fill="#B45309" />
              {/* Eye */}
              <circle cx="18.6" cy="10.4" r="1" fill="#0F172A" />
              {/* Cute Pink Nose */}
              <circle cx="22.8" cy="11.2" r="1.1" fill="#F43F5E" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}
