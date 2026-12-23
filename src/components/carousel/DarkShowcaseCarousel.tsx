"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ArrowUpRight,
} from "lucide-react";
import { DESIGN_CONCEPT_OPTIONS, Portfolio } from "@/types/database";
import { cn } from "@/lib/utils";

interface DarkShowcaseCarouselProps {
  portfolios: Portfolio[];
}

const SLOTS_SINGLE = [0] as const;
const SLOTS_PAIR = [-2, -1, 0, 1, 2] as const;
const SLOTS_MULTI = [-3, -2, -1, 0, 1, 2, 3] as const;

function getShortConceptLabel(portfolio: Portfolio): string {
  const format =
    portfolio.media_type === "instastory" ? "Instastory" : "Feed Carousel";
  const matched = DESIGN_CONCEPT_OPTIONS.find(
    (opt) => opt.value === portfolio.design_concept
  );
  if (matched) return matched.shortLabel;
  return format;
}

/**
 * Apple-Style Minimalist 3D Showcase Carousel
 * - Monotonic virtual slot ring: infinite smooth motion with zero jump/fly-back
 * - Supports 2-finger horizontal touchpad swipe, pointer drag, and arrow controls
 * - Airy composition with generous breathing space between header, cards, controls, and next-page cue
 */
export function DarkShowcaseCarousel({
  portfolios,
}: DarkShowcaseCarouselProps) {
  const count = portfolios.length;
  const [step, setStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [cardStepPx, setCardStepPx] = useState(318);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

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
      const mobile = w < 640;
      setIsMobileViewport(mobile);
      if (mobile) {
        // Center card is 214px (half 107) + side card scaled 0.8 (half ~86) => ~42px airy gap
        setCardStepPx(Math.round(Math.max(232, Math.min(252, w * 0.61))));
      } else if (w < 1024) {
        setCardStepPx(292);
      } else {
        setCardStepPx(318);
      }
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
        "relative flex min-h-0 w-full scroll-mt-16 flex-col items-center justify-center overflow-x-clip py-10 text-[#1D1D1F] transition-colors duration-300 dark:text-white sm:py-12 lg:min-h-[calc(100dvh-4rem)]",
        count > 1 && (isDragging ? "cursor-grabbing" : "cursor-grab")
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      onLostPointerCapture={resetDragState}
    >
      {/* Seamless Light-Mode Vertical Tonal Blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FBFBFD] via-[#F5F5F7] to-[#FBFBFD] dark:hidden"
      />

      {/* Restrained Dark-Mode Ambient Spotlight (smoothly dissolves well inside section bounds) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-[100px] dark:opacity-30 sm:h-[380px] sm:w-[660px]"
        style={{
          background:
            "radial-gradient(circle, var(--neon-color) 0%, transparent 65%)",
        }}
      />

      {/* Clean Minimalist Header */}
      <div className="relative z-20 mx-auto mb-5 max-w-2xl px-4 text-center sm:mb-7 sm:px-6">
        <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-[32px]">
          Highlighted Showcase
        </h2>
      </div>

      {/* Airy 3D Stage */}
      <div
        className="perspective-1200 pointer-events-none relative z-10 mx-auto -my-2 h-[432px] w-full max-w-[1440px] sm:-my-[56px] sm:h-[580px] md:-my-[72px] md:h-[640px]"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        }}
      >
        {visibleSlots.map((slot) => {
          const virtualPos = step + slot;
          const itemIndex = ((virtualPos % count) + count) % count;
          const item = portfolios[itemIndex];

          const absSlot = Math.abs(slot);
          const isCenter = slot === 0;
          const isInteractive = count === 2 ? absSlot <= 1 : absSlot <= 2;

          const translateX = slot * cardStepPx + dragOffsetPx;
          const scale = isCenter
            ? 1.0
            : absSlot === 1
            ? isMobileViewport
              ? 0.8
              : 0.85
            : absSlot === 2
            ? 0.68
            : 0.56;
          const opacity = isCenter
            ? 1
            : absSlot === 1
            ? isMobileViewport
              ? 0.55
              : 0.62
            : absSlot === 2
            ? count === 2 || isMobileViewport
              ? 0
              : 0.24
            : 0;
          const rotateY = slot * (isMobileViewport ? -10 : -8);
          const zIndex = isCenter
            ? 25
            : absSlot === 1
            ? 15
            : absSlot === 2
            ? 8
            : 1;
          const blurPx = isCenter ? 0 : absSlot === 1 ? 0.5 : 2;
          const isStory = item.media_type === "instastory";

          return (
            <motion.div
              key={virtualPos}
              initial={{
                x: translateX,
                y: "-50%",
                scale,
                opacity: 0,
                rotateY,
              }}
              animate={{
                x: translateX,
                y: "-50%",
                scale,
                opacity,
                rotateY,
              }}
              transition={
                isDragging
                  ? { duration: 0.06, ease: "linear" }
                  : { duration: 0.78, ease: [0.22, 1, 0.36, 1] }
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
                "absolute left-1/2 top-1/2 select-none",
                isStory
                  ? "-ml-[82px] w-[164px] sm:-ml-[100px] sm:w-[200px] md:-ml-[110px] md:w-[220px]"
                  : "-ml-[107px] w-[214px] sm:-ml-[132px] sm:w-[264px] md:-ml-[146px] md:w-[292px]",
                !isCenter && "cursor-pointer"
              )}
            >
              <div
                className={cn(
                  "liquid-glass-card group relative flex flex-col overflow-hidden rounded-[22px] p-2.5 transition-all duration-500 sm:rounded-[26px] sm:p-3.5",
                  isCenter
                    ? "showcase-center-card shadow-[0_24px_60px_-16px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.06] dark:ring-white/15"
                    : absSlot === 1
                    ? "dark:brightness-85"
                    : "dark:brightness-60"
                )}
              >
                {/* Minimal Apple Top Metadata Row */}
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span className="truncate text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] sm:text-[11.5px]">
                    {item.category}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-medium tabular-nums text-[#86868B] dark:text-[#8E8E93] sm:text-[11px]">
                    {isStory
                      ? `${item.slide_count} Story`
                      : `${item.slide_count} Slide`}
                  </span>
                </div>

                {/* Clean Uncluttered Artwork Frame (Exact 3:4 Feed & Full 9:16 Story) */}
                <div
                  className={cn(
                    "relative w-full overflow-hidden rounded-[16px] bg-[#141414] sm:rounded-[18px]",
                    isStory ? "aspect-[9/16]" : "aspect-[3/4]"
                  )}
                >
                  {isStory && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.cover_image || item.slides[0]}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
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
                      isCenter && !isStory && "group-hover:scale-[1.03]"
                    )}
                  />
                </div>

                {/* Clean Minimal Footer */}
                <div className="mt-3 flex items-center justify-between gap-2.5 px-1">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[11.5px] text-[#6E6E73] dark:text-[#8E8E93]">
                      {getShortConceptLabel(item)}
                    </p>
                  </div>

                  {isCenter ? (
                    <Link
                      href={`/portfolio/${item.slug}`}
                      aria-label={`Buka detail ${item.title}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1D1D1F] text-white transition-transform duration-200 hover:scale-105 active:scale-95 dark:bg-[#F5F5F7] dark:text-[#1D1D1F]"
                    >
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
                    </Link>
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-[#1D1D1F]/40 dark:bg-white/[0.08] dark:text-white/40">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Floating Playback & Navigation Controls with Airy Spacing */}
      {count > 1 && (
        <div className="relative z-30 mt-6 flex flex-col items-center px-4 sm:mt-8">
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
                        ? { backgroundColor: "var(--accent-color)" }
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

      {/* Matching Scroll Cue to Centered Next Page (Preview Karya) */}
      <motion.a
        href="#preview-karya"
        onClick={(e) => {
          const target = document.getElementById("preview-karya");
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.2 }}
        aria-label="Gulir ke Preview Karya"
        className="group relative z-30 mx-auto mt-5 inline-flex flex-col items-center gap-0.5 text-[11px] font-medium tracking-wide text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-zinc-500 dark:hover:text-zinc-200 sm:mt-6"
      >
        <span>Preview Karya</span>
        <motion.span
          animate={{ y: [0, 4, 0] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </motion.a>
    </div>
  );
}
