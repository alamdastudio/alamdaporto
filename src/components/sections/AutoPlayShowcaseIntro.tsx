"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  MessageCircle,
  Pause,
  Play,
  Send,
  Sparkles,
} from "lucide-react";
import { DESIGN_CONCEPT_OPTIONS, Portfolio } from "@/types/database";
import { MotionSection } from "@/components/ui/MotionSection";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { SelectedOrderPreset } from "@/components/sections/PricingSection";
import { cn } from "@/lib/utils";

interface AutoPlayShowcaseIntroProps {
  portfolios: Portfolio[];
  onOpenOrderModal: (preset?: SelectedOrderPreset) => void;
}

const SLIDE_INTERVAL_MS = 2700;

function getConceptShortLabel(portfolio: Portfolio): string {
  const matched = DESIGN_CONCEPT_OPTIONS.find(
    (opt) => opt.value === portfolio.design_concept
  );
  if (matched) return matched.shortLabel;
  return "Seamless Feed Design";
}

function selectIntroPortfolios(portfolios: Portfolio[]): Portfolio[] {
  const multiSlideFeeds = portfolios.filter(
    (p) => (p.media_type || "feed") === "feed" && p.slides.length >= 3
  );
  if (multiSlideFeeds.length <= 3) return multiSlideFeeds;

  const picked: Portfolio[] = [];
  const usedIds = new Set<string>();
  const usedCategories = new Set<string>();

  const pickOne = (candidate?: Portfolio) => {
    if (!candidate || usedIds.has(candidate.id)) return;
    picked.push(candidate);
    usedIds.add(candidate.id);
    usedCategories.add(candidate.category);
  };

  // Slot 1: Signature Pendakian Gunung seamless carousel
  pickOne(
    multiSlideFeeds.find(
      (p) =>
        p.category === "Pendakian Gunung" &&
        p.is_featured_hero &&
        Boolean(p.design_concept)
    ) ||
      multiSlideFeeds.find((p) => p.category === "Pendakian Gunung") ||
      multiSlideFeeds[0]
  );

  // Slots 2 & 3: Distinct categories with featured seamless carousels
  while (picked.length < 3) {
    const nextDistinct =
      multiSlideFeeds.find(
        (p) =>
          !usedIds.has(p.id) &&
          !usedCategories.has(p.category) &&
          p.category !== "Other (Lainnya)" &&
          p.is_featured_hero &&
          Boolean(p.design_concept)
      ) ||
      multiSlideFeeds.find(
        (p) =>
          !usedIds.has(p.id) &&
          !usedCategories.has(p.category) &&
          p.is_featured_hero
      ) ||
      multiSlideFeeds.find(
        (p) => !usedIds.has(p.id) && !usedCategories.has(p.category)
      ) ||
      multiSlideFeeds.find((p) => !usedIds.has(p.id));

    if (!nextDistinct) break;
    pickOne(nextDistinct);
  }

  return picked;
}

function AutoPlayFeedCard({
  portfolio,
  igHandle,
  initialDelayMs,
  onOrderSimilar,
}: {
  portfolio: Portfolio;
  igHandle: string;
  initialDelayMs: number;
  onOrderSimilar: () => void;
}) {
  const slides =
    portfolio.slides.length > 0
      ? portfolio.slides
      : portfolio.cover_image
      ? [portfolio.cover_image]
      : [];
  const total = slides.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Automatic hands-free slide progression (staggered between cards for organic rhythm)
  useEffect(() => {
    if (total <= 1 || isPaused) return;

    let intervalId: number | null = null;
    const startTimer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % total);
      intervalId = window.setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % total);
      }, SLIDE_INTERVAL_MS);
    }, initialDelayMs + SLIDE_INTERVAL_MS);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [total, isPaused, initialDelayMs]);

  const goPrev = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  return (
    <article className="liquid-glass-card group flex flex-col overflow-hidden rounded-[28px] p-3.5 transition-all duration-300 sm:p-4">
      {/* Authentic Instagram Post Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="shrink-0 rounded-full bg-black/10 p-[1.5px] dark:bg-white/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/daofeed-avatar.webp"
              alt={igHandle}
              className="h-8 w-8 rounded-full border border-white object-cover dark:border-[#1C1C1C]"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="truncate text-[13px] font-bold leading-tight text-[#1D1D1F] dark:text-white">
                {igHandle}
              </span>
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095F6]" />
            </div>
            <p className="truncate text-[11px] font-medium leading-tight text-[#6E6E73] dark:text-zinc-400">
              {portfolio.category} · {getConceptShortLabel(portfolio)}
            </p>
          </div>
        </div>

        {/* Live Auto-Play Status & Pause/Play Control */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-[#F5F5F7] px-2.5 py-1 text-[10.5px] font-bold text-[#1D1D1F] dark:border-white/10 dark:bg-white/[0.07] dark:text-zinc-200">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                !isPaused && "animate-pulse"
              )}
              style={{
                backgroundColor: isPaused ? "#71717A" : "var(--neon-color)",
              }}
            />
            <span>
              {activeIndex + 1}/{total}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Putar otomatis slide" : "Jeda slide"}
            title={isPaused ? "Putar Otomatis" : "Jeda"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.08] bg-white/80 text-[#1D1D1F] transition-colors hover:bg-white dark:border-white/10 dark:bg-white/[0.08] dark:text-zinc-200 dark:hover:bg-white/15"
          >
            {isPaused ? (
              <Play className="h-3 w-3 fill-current" />
            ) : (
              <Pause className="h-3 w-3 fill-current" />
            )}
          </button>
        </div>
      </div>

      {/* Seamless Auto-Gliding 4:5 Feed Carousel Viewport */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[22px] bg-[#F5F5F7] ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
        {/* Animated Seamless Horizontal Track (0px gap so connected slides flow naturally) */}
        <motion.div
          className="flex h-full w-full"
          animate={{ x: `-${activeIndex * 100}%` }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          {slides.map((src, idx) => (
            <div
              key={`${portfolio.id}-slide-${idx}`}
              className="relative h-full w-full shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${portfolio.title} — Slide ${idx + 1}`}
                loading={idx <= 1 ? "eager" : "lazy"}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </motion.div>

        {/* Top Auto-Play Progress Segments */}
        {total > 1 && (
          <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex gap-1">
            {slides.map((_, idx) => {
              const isPast = idx < activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={`${portfolio.id}-prog-${idx}`}
                  className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/30 backdrop-blur-sm"
                >
                  {isPast ? (
                    <div className="h-full w-full rounded-full bg-white" />
                  ) : isCurrent ? (
                    <motion.div
                      key={`${portfolio.id}-bar-${activeIndex}-${isPaused}`}
                      className="h-full rounded-full bg-white"
                      initial={{ width: isPaused ? "100%" : "0%" }}
                      animate={{ width: "100%" }}
                      transition={
                        isPaused
                          ? { duration: 0 }
                          : {
                              duration: SLIDE_INTERVAL_MS / 1000,
                              ease: "linear",
                            }
                      }
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom-Right Subtle Slide Badge */}
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">
          <Layers
            className="h-3 w-3"
            style={{ color: "var(--neon-color)" }}
          />
          <span>
            Slide {activeIndex + 1} dari {total}
          </span>
        </div>

        {/* Optional Subtle Hover Arrows (in case visitor wants to jump manually) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide sebelumnya"
              className="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition-all hover:bg-black/65 group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide berikutnya"
              className="absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition-all hover:bg-black/65 group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Authentic Instagram Action Bar + Centered Slide Dots */}
      <div className="mt-3.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-3 text-[#1D1D1F] dark:text-zinc-200">
          <Heart className="h-[18px] w-[18px] fill-rose-500 text-rose-500" />
          <MessageCircle className="h-[18px] w-[18px] opacity-80" />
          <Send className="h-[18px] w-[18px] opacity-80" />
        </div>

        {/* Interactive Slide Dots */}
        {total > 1 && (
          <div className="flex items-center gap-1">
            {slides.map((_, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={`${portfolio.id}-dot-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat slide ${idx + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    active
                      ? "w-4"
                      : "w-1.5 bg-black/20 hover:bg-black/40 dark:bg-white/25 dark:hover:bg-white/50"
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
        )}

        <Bookmark className="h-[18px] w-[18px] text-[#1D1D1F] opacity-80 dark:text-zinc-200" />
      </div>

      {/* Compact Connected Filmstrip Preview (shows full seamless sequence at a glance) */}
      {total > 1 && (
        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
          {slides.map((src, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={`${portfolio.id}-thumb-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Pilih slide ${idx + 1}`}
                className={cn(
                  "relative h-9 w-7 shrink-0 overflow-hidden rounded-md transition-all duration-200",
                  active
                    ? "scale-105 opacity-100 ring-2"
                    : "opacity-55 hover:opacity-90"
                )}
                style={
                  active
                    ? {
                        boxShadow: "0 0 0 2px var(--accent-color)",
                      }
                    : undefined
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Thumbnail slide ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Caption & Action Footer */}
      <div className="mt-3.5 flex flex-1 flex-col justify-between border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]">
        <div>
          <h3 className="text-base font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-lg">
            {portfolio.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
            <span className="font-bold text-[#1D1D1F] dark:text-zinc-200">
              {igHandle}
            </span>{" "}
            {portfolio.caption}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOrderSimilar}
            className="liquid-glass-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-white transition-transform hover:scale-[1.01] active:scale-[0.98]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Order Konsep Ini</span>
          </button>

          <Link
            href={`/portfolio/${portfolio.slug}`}
            className="liquid-glass-pill inline-flex items-center justify-center gap-1 rounded-full px-4 py-2.5 text-xs font-bold text-[#1D1D1F] transition-transform hover:scale-[1.02] dark:text-zinc-100"
          >
            <span>Lihat Detail</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function AutoPlayShowcaseIntro({
  portfolios,
  onOpenOrderModal,
}: AutoPlayShowcaseIntroProps) {
  const { settings } = useSiteSettings();
  const igHandle = (settings.instagram_handle || "@daofeed.in").replace(
    /^@/,
    ""
  );

  const featuredPosts = useMemo(
    () => selectIntroPortfolios(portfolios),
    [portfolios]
  );

  if (featuredPosts.length === 0) return null;

  return (
    <MotionSection className="bg-transparent py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
            <span
              className="h-2 w-2 animate-pulse rounded-full"
              style={{ backgroundColor: "var(--neon-color)" }}
            />
            <span>STUDIO LIVE PREVIEW · AUTO-SLIDE CAROUSEL</span>
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-5xl sm:leading-[1.08]">
            Lihat Langsung 1 Postingan Bergerak Utuh.
          </h2>
        </div>

        {/* 3 Auto-Playing Instagram Feed Post Mockups (compact 3-column studio reel) */}
        <div
          className={cn(
            "mx-auto mt-10 grid gap-5 sm:mt-12 lg:gap-6",
            featuredPosts.length === 1
              ? "max-w-md grid-cols-1"
              : featuredPosts.length === 2
              ? "max-w-4xl grid-cols-1 md:grid-cols-2"
              : "max-w-6xl grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {featuredPosts.map((portfolio, idx) => (
            <AutoPlayFeedCard
              key={portfolio.id}
              portfolio={portfolio}
              igHandle={igHandle}
              initialDelayMs={idx * 950}
              onOrderSimilar={() =>
                onOpenOrderModal({
                  serviceType: "feed",
                  quantity: Math.min(20, Math.max(1, portfolio.slide_count || 5)),
                })
              }
            />
          ))}
        </div>
      </div>
    </MotionSection>
  );
}
