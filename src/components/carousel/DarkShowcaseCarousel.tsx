"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowUpRight,
  Layers,
  Smartphone,
  BadgeCheck,
  MoreHorizontal,
} from "lucide-react";
import { DESIGN_CONCEPT_OPTIONS, Portfolio } from "@/types/database";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { cn } from "@/lib/utils";

interface DarkShowcaseCarouselProps {
  portfolios: Portfolio[];
}

const SLOTS_SINGLE = [0] as const;
const SLOTS_PAIR = [-2, -1, 0, 1, 2] as const;
const SLOTS_MULTI = [-3, -2, -1, 0, 1, 2, 3] as const;

function getYearFromDate(dateStr?: string): string {
  if (!dateStr) return "2026";
  const match = dateStr.match(/\d{4}/);
  return match ? match[0] : "2026";
}

function getShortRoleLabel(portfolio: Portfolio): string {
  const format =
    portfolio.media_type === "instastory" ? "Instastory Design" : "Feed Design";
  const matched = DESIGN_CONCEPT_OPTIONS.find(
    (opt) => opt.value === portfolio.design_concept
  );
  if (matched) {
    return `${portfolio.category} · ${matched.shortLabel}`;
  }
  return `${portfolio.category} · ${format}`;
}

/**
 * Motion Graphic Theme-Adaptive UI Carousel Showcase
 * - Monotonic virtual slot ring: infinite seamless Right-to-Left motion with zero jump/fly-back
 * - Supports effortless 2-finger horizontal touchpad swipe, mouse/touch drag anywhere on stage, and arrow controls
 * - Shows full uncropped 9:16 preview for Instastory items with ambient blurred backdrop
 * - Adapts seamlessly to Light Mode (Apple #F5F5F7) & nuanced Midnight-Sapphire Dark Mode
 */
export function DarkShowcaseCarousel({
  portfolios,
}: DarkShowcaseCarouselProps) {
  const { settings } = useSiteSettings();
  const igHandle = (settings.instagram_handle || "@daofeed.in").replace(
    /^@/,
    ""
  );
  const count = portfolios.length;
  const [step, setStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [cardStepPx, setCardStepPx] = useState(328);

  const stageRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const wheelAccumRef = useRef(0);
  const wheelLockUntilRef = useRef(0);
  const wheelIdleTimerRef = useRef<number | null>(null);

  const pointerIdRef = useRef<number | null>(null);
  const pointerStartXRef = useRef(0);
  const pointerStartYRef = useRef(0);
  const horizontalDragLockRef = useRef<boolean | null>(null);
  const suppressClickUntilRef = useRef(0);

  useEffect(() => {
    const updateSpacing = () => {
      const w = window.innerWidth;
      if (w < 640) setCardStepPx(238);
      else if (w < 1024) setCardStepPx(292);
      else setCardStepPx(336);
    };
    updateSpacing();
    window.addEventListener("resize", updateSpacing);
    return () => window.removeEventListener("resize", updateSpacing);
  }, []);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setStep((prev) => prev + 1);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setStep((prev) => prev - 1);
  }, [count]);

  const jumpToPortfolio = useCallback(
    (targetModIdx: number) => {
      if (count <= 1) return;
      const currentMod = ((step % count) + count) % count;
      let diff = targetModIdx - currentMod;
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
      setStep((prev) => prev + diff);
    },
    [count, step]
  );

  // Two-finger horizontal touchpad / trackpad swipe anywhere on the Showcase stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el || count <= 1) return;

    const handleWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      // Only handle clearly horizontal swipes so normal vertical page scroll stays native
      if (absX <= absY || absX < 2) return;

      e.preventDefault();

      const now = Date.now();
      if (wheelIdleTimerRef.current) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
      wheelIdleTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
      }, 150);

      if (now < wheelLockUntilRef.current) return;

      wheelAccumRef.current += e.deltaX;

      if (Math.abs(wheelAccumRef.current) >= 38) {
        if (wheelAccumRef.current > 0) {
          goNext();
        } else {
          goPrev();
        }
        wheelAccumRef.current = 0;
        wheelLockUntilRef.current = now + 420;
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
      if (wheelIdleTimerRef.current) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
    };
  }, [count, goNext, goPrev]);

  // Motion graphic rhythm: keeps gliding continuously unless visitor clicks Pause
  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      if (!isDraggingRef.current) {
        setStep((prev) => prev + 1);
      }
    }, 3200);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  if (count === 0) return null;

  const activeModIndex = ((step % count) + count) % count;
  const visibleSlots =
    count === 1 ? SLOTS_SINGLE : count === 2 ? SLOTS_PAIR : SLOTS_MULTI;

  // Click-and-drag (mouse) & finger swipe (touch) anywhere in the Showcase area
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    // Allow control buttons & direct detail link arrow to receive normal clicks
    if ((e.target as HTMLElement).closest("button, a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    pointerIdRef.current = e.pointerId;
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    horizontalDragLockRef.current = null;
    isDraggingRef.current = true;
    setIsDragging(true);
    setDragOffsetPx(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - pointerStartXRef.current;
    const dy = e.clientY - pointerStartYRef.current;

    if (
      horizontalDragLockRef.current === null &&
      (Math.abs(dx) > 6 || Math.abs(dy) > 6)
    ) {
      horizontalDragLockRef.current = Math.abs(dx) >= Math.abs(dy);
    }

    if (!horizontalDragLockRef.current) return;

    // Gentle damped live visual drag preview
    const clamped = Math.max(-140, Math.min(140, dx * 0.55));
    setDragOffsetPx(clamped);
  };

  const resetDragState = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
    setDragOffsetPx(0);
    pointerIdRef.current = null;
    horizontalDragLockRef.current = null;
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - pointerStartXRef.current;
    if (horizontalDragLockRef.current && Math.abs(dx) > 38) {
      if (dx < 0) goNext();
      else goPrev();
      suppressClickUntilRef.current = Date.now() + 180;
    }

    resetDragState();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div
      id="showcase"
      ref={stageRef}
      style={{ touchAction: "pan-y" }}
      className={cn(
        "relative w-full scroll-mt-14 overflow-x-clip py-14 text-[#1D1D1F] transition-colors duration-300 dark:text-white sm:scroll-mt-16 sm:py-20",
        count > 1 && (isDragging ? "cursor-grabbing" : "cursor-grab")
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      onLostPointerCapture={resetDragState}
    >
      {/* Light-Mode-Only Architectural Band & Hairline Dividers (omitted in Dark Mode for seamless neon glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#F5F5F7] dark:hidden"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-black/[0.06] dark:hidden" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-black/[0.06] dark:hidden" />

      {/* Rich Dedicated Neon Stage Glow (Showcase Spotlight in Dark Mode — controlled by Admin Dark Neon Color) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[660px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[125px] dark:opacity-55 sm:h-[600px] sm:w-[860px]"
        style={{
          background:
            "radial-gradient(circle, var(--neon-color) 0%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[310px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[90px] dark:opacity-30"
        style={{
          background:
            "radial-gradient(circle, var(--neon-color) 0%, transparent 68%)",
        }}
      />

      {/* Section Header inside Showcase Stage (compact spacing so 3D cards sit directly beneath) */}
      <div className="relative z-20 mx-auto mb-6 max-w-6xl px-4 text-center sm:mb-8 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6E6E73] dark:text-zinc-400">
          Highlighted Showcase · ALAMDA CREACTIVE STUDIO
        </p>
        <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-3xl">
          Karya Unggulan dalam Sorotan.
        </h2>
      </div>

      {/* Subtle 3D Spatial Perspective Floor Reflection beneath the 3D Stage */}
      <div
        aria-hidden="true"
        className="spatial-stage-floor pointer-events-none absolute bottom-12 left-1/2 z-0 h-44 w-[82%] max-w-4xl -translate-x-1/2"
      />

      {/* Motion Graphic 3D Stage with True Transparent Alpha Edge Mask + generous vertical headroom so card neon glow never clips flat */}
      <div
        className="perspective-1200 relative z-10 mx-auto -my-[75px] h-[610px] w-full max-w-[1440px] sm:-my-[75px] sm:h-[670px] md:-my-[78px] md:h-[710px]"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 11%, black 89%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, black 11%, black 89%, transparent 100%)",
        }}
      >

        {/* Infinite Monotonic Virtual Slots (only Admin-selected Highlight portfolios) */}
        {visibleSlots.map((slot) => {
          const virtualPos = step + slot;
          const itemIndex = ((virtualPos % count) + count) % count;
          const item = portfolios[itemIndex];

          const absSlot = Math.abs(slot);
          const isCenter = slot === 0;
          const isInteractive = count === 2 ? absSlot <= 1 : absSlot <= 2;

          const translateX = slot * cardStepPx + dragOffsetPx;
          const scale = isCenter
            ? 1.04
            : absSlot === 1
            ? 0.85
            : absSlot === 2
            ? 0.69
            : 0.56;
          const opacity = isCenter
            ? 1
            : absSlot === 1
            ? 0.65
            : absSlot === 2
            ? count === 2
              ? 0
              : 0.28
            : 0;
          const rotateY = slot * -8;
          const zIndex = isCenter
            ? 25
            : absSlot === 1
            ? 15
            : absSlot === 2
            ? 8
            : 1;
          const blurPx = isCenter ? 0 : absSlot === 1 ? 0.5 : 2;

          const year = getYearFromDate(item.posted_at);
          const isStory = item.media_type === "instastory";

          return (
            <motion.div
              key={virtualPos}
              initial={{
                x: translateX,
                scale,
                opacity: 0,
                rotateY,
              }}
              animate={{
                x: translateX,
                scale,
                opacity,
                rotateY,
              }}
              transition={
                isDragging
                  ? { duration: 0.06, ease: "linear" }
                  : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
              }
              style={{
                zIndex,
                filter: blurPx > 0 ? `blur(${blurPx}px)` : "none",
                pointerEvents: isInteractive ? "auto" : "none",
              }}
              onClick={() => {
                if (Date.now() < suppressClickUntilRef.current) return;
                if (!isCenter) setStep((prev) => prev + slot);
              }}
              className={cn(
                "absolute left-1/2 top-1/2 -ml-[130px] -mt-[216px] w-[260px] select-none sm:-ml-[148px] sm:-mt-[244px] sm:w-[296px] md:-ml-[160px] md:-mt-[260px] md:w-[320px]",
                !isCenter && "cursor-pointer"
              )}
            >
              <div
                className={cn(
                  "liquid-glass-card group relative flex h-[432px] flex-col overflow-hidden rounded-[30px] p-3.5 transition-all duration-500 sm:h-[488px] sm:p-4 md:h-[520px]",
                  isCenter
                    ? "showcase-center-card shadow-[0_28px_72px_-16px_rgba(15,23,42,0.18)] ring-1 ring-white/90 dark:ring-white/15 dark:brightness-105"
                    : absSlot === 1
                    ? "dark:brightness-85"
                    : "dark:brightness-60"
                )}
              >
                {/* TOP BAR: Header Ala Instagram (Avatar + Username Verified + Kategori & •••) */}
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <div
                      className={cn(
                        "shrink-0 rounded-full p-[1.5px]",
                        isStory
                          ? "bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600"
                          : "bg-black/10 dark:bg-white/15"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo/daofeed-avatar.webp"
                        alt={igHandle}
                        draggable={false}
                        className="h-7 w-7 rounded-full border border-white object-cover dark:border-[#1C1C1C]"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="truncate text-[12px] font-bold leading-tight text-[#1D1D1F] dark:text-white">
                          {igHandle}
                        </span>
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095F6]" />
                      </div>
                      <p className="truncate text-[10px] font-medium leading-tight text-[#86868B] dark:text-zinc-400">
                        {item.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-[#86868B] dark:text-zinc-400">
                    <span className="rounded-full border border-black/[0.06] bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#6E6E73] dark:border-white/15 dark:bg-white/[0.08] dark:text-zinc-200">
                      {year}
                    </span>
                    <MoreHorizontal className="h-4 w-4" />
                  </div>
                </div>

                {/* CENTER: Mockup Karya Desain (Instastory tampil 9:16 utuh tanpa terpotong!) */}
                <div className="relative flex-1 overflow-hidden rounded-[20px] bg-[#F5F5F7] ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
                  {isStory && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.cover_image || item.slides[0]}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl"
                    />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.cover_image || item.slides[0]}
                    alt={item.title}
                    draggable={false}
                    loading="eager"
                    className={cn(
                      "relative h-full w-full transition-transform duration-700",
                      isStory ? "object-contain" : "object-cover",
                      isCenter &&
                        (isStory
                          ? "group-hover:scale-[1.02]"
                          : "group-hover:scale-[1.03]")
                    )}
                  />

                  <div className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-white/95 backdrop-blur-md">
                    {isStory ? (
                      <>
                        <Smartphone className="h-3 w-3 text-pink-400" />
                        <span>Story · {item.slide_count}</span>
                      </>
                    ) : (
                      <>
                        <Layers
                          className="h-3 w-3"
                          style={{ color: "var(--neon-color)" }}
                        />
                        <span>{item.slide_count} Slide</span>
                      </>
                    )}
                  </div>

                  {!isStory && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent" />
                  )}
                </div>

                {/* BOTTOM: Judul Proyek & Kategori Peran */}
                <div className="mt-3.5 flex items-end justify-between gap-2 px-0.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[15px] font-bold tracking-tight text-[#1D1D1F] dark:text-white sm:text-base">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#6E6E73] dark:text-slate-400">
                      {getShortRoleLabel(item)}
                    </p>
                  </div>

                  {isCenter ? (
                    <Link
                      href={`/portfolio/${item.slug}`}
                      aria-label={`Buka detail ${item.title}`}
                      className="liquid-glass-btn-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-200 hover:scale-105 active:scale-95"
                    >
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                    </Link>
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-[#1D1D1F]/50 dark:bg-white/10 dark:text-white/60">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Floating Playback & Navigation Controls (touch-friendly 40px+ targets for HP & iPad) */}
      {count > 1 && (
        <div className="relative z-30 mt-6 flex flex-col items-center gap-2.5 px-4">
          <div className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-full p-1.5 sm:gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Karya sebelumnya"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F] transition-colors hover:bg-black/[0.06] active:scale-95 dark:text-white dark:hover:bg-white/15 sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 px-1.5 sm:px-2">
              {portfolios.map((p, i) => {
                const active = i === activeModIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => jumpToPortfolio(i)}
                    aria-label={`Lihat ${p.title}`}
                    className={cn(
                      "h-2 cursor-pointer rounded-full transition-all duration-300 sm:h-1.5",
                      active
                        ? "w-6"
                        : "w-2 bg-black/20 hover:bg-black/45 dark:bg-white/30 dark:hover:bg-white/60 sm:w-1.5"
                    )}
                    style={
                      active
                        ? { backgroundColor: "var(--neon-color)" }
                        : undefined
                    }
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              aria-label="Karya berikutnya"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F] transition-colors hover:bg-black/[0.06] active:scale-95 dark:text-white dark:hover:bg-white/15 sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="h-4 w-px bg-black/10 dark:bg-white/15" />

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? "Lanjutkan animasi" : "Jeda animasi"}
              title={isPaused ? "Putar Otomatis" : "Jeda"}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] active:scale-95 dark:text-zinc-300 dark:hover:bg-white/15 dark:hover:text-white sm:h-9 sm:w-9"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Pause className="h-3.5 w-3.5 fill-current" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
