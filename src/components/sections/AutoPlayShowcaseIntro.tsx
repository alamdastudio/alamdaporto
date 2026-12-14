"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { DESIGN_CONCEPT_OPTIONS, Portfolio } from "@/types/database";
import { MotionSection } from "@/components/ui/MotionSection";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { SpatialStage4D } from "@/components/ui/SpatialStage4D";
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
  return portfolio.media_type === "instastory"
    ? "Instastory"
    : "Feed Carousel";
}

function selectIntroPortfolios(portfolios: Portfolio[]): Portfolio[] {
  const adminPicked = portfolios
    .filter(
      (p) => p.is_featured_autoplay && (p.slides.length > 0 || p.cover_image)
    )
    .slice(0, 3);
  if (adminPicked.length > 0) {
    return adminPicked;
  }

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

  while (picked.length < 3) {
    const nextDistinct =
      multiSlideFeeds.find(
        (p) =>
          !usedIds.has(p.id) &&
          !usedCategories.has(p.category) &&
          p.category !== "Lainnya" &&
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
  const isStory = portfolio.media_type === "instastory";

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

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
    <SpatialCard3D
      intensity="subtle"
      className="liquid-glass-card group flex h-full flex-col overflow-hidden rounded-[22px] p-3 sm:p-3.5"
    >
      {/* Clean Top Bar */}
      <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-avatar.webp"
            alt={igHandle}
            className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
          />
          <span className="truncate text-[12.5px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {portfolio.category}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-[11px] font-medium tabular-nums text-[#6E6E73] dark:text-[#8E8E93]">
            {activeIndex + 1}/{total}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Putar otomatis slide" : "Jeda slide"}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            {isPaused ? (
              <Play className="h-3 w-3 fill-current" />
            ) : (
              <Pause className="h-3 w-3 fill-current" />
            )}
          </button>
        </div>
      </div>

      {/* Auto-Gliding Viewport (Exact 3:4 Feed 1080x1440 & 9:16 Story 1080x1920) */}
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-[16px] bg-[#141414]",
          isStory ? "aspect-[9/16]" : "aspect-[3/4]"
        )}
      >
        <motion.div
          className="flex h-full w-full"
          animate={{ x: `-${activeIndex * 100}%` }}
          transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        >
          {slides.map((src, idx) => (
            <div
              key={`${portfolio.id}-slide-${idx}`}
              className="relative h-full w-full shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${portfolio.title} Slide ${idx + 1}`}
                loading={idx <= 1 ? "eager" : "lazy"}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </motion.div>

        {/* Hairline Progress Segments */}
        {total > 1 && (
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex gap-1">
            {slides.map((_, idx) => {
              const isPast = idx < activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={`${portfolio.id}-prog-${idx}`}
                  className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/30"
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

        {/* Prev / Next Controls */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide sebelumnya"
              className="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white opacity-80 backdrop-blur-md transition-opacity hover:bg-black/65 lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide berikutnya"
              className="absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white opacity-80 backdrop-blur-md transition-opacity hover:bg-black/65 lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Editorial Clean Footer (readable title + quiet subtitle + restrained controls) */}
      <div className="mt-3 flex items-center justify-between gap-2.5 px-0.5">
        <Link href={`/portfolio/${portfolio.slug}`} className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-semibold leading-snug tracking-[-0.01em] text-[#1D1D1F] transition-opacity group-hover:opacity-85 dark:text-[#F5F5F7]">
            {portfolio.title}
          </h3>
          <p className="mt-0.5 truncate text-[11.5px] text-[#6E6E73] dark:text-[#8E8E93]">
            {total} {isStory ? "Story" : "Slide"} · {getConceptShortLabel(portfolio)}
          </p>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOrderSimilar}
            className="cursor-pointer rounded-full border border-black/[0.08] bg-black/[0.04] px-3 py-1.5 text-[11.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#1D1D1F] hover:text-white dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:hover:bg-white dark:hover:text-[#1D1D1F]"
          >
            Order
          </button>
          <Link
            href={`/portfolio/${portfolio.slug}`}
            aria-label={`Lihat detail ${portfolio.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-[#6E6E73] transition-colors hover:bg-black/[0.09] hover:text-[#1D1D1F] dark:bg-white/[0.06] dark:text-[#A1A1A6] dark:hover:bg-white/[0.12] dark:hover:text-white"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </SpatialCard3D>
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
    <MotionSection
      id="preview-karya"
      className="flex min-h-0 scroll-mt-16 flex-col justify-center bg-[#FBFBFD] py-8 transition-colors duration-300 dark:bg-[#1C1C1C] sm:py-12 lg:min-h-[calc(100dvh-4rem)] lg:py-14"
    >
      <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 lg:px-8">
        {/* Sculptural Recessed Studio Room centered cleanly inside 1 viewport */}
        <div className="rounded-[28px] border border-black/[0.06] bg-[#EFEFF3] px-4 py-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:rounded-[40px] sm:px-8 sm:py-10 lg:px-10 lg:py-12">
          {/* Balanced 3-Card Auto-Play Reel with Smooth Spotlight Zoom on Hover */}
          <SpatialStage4D>
            <div
              className={cn(
                "no-scrollbar group/reel mx-auto flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 sm:grid sm:items-center sm:gap-5 sm:overflow-visible sm:pb-0 lg:gap-6",
                featuredPosts.length === 1
                  ? "max-w-[340px] sm:grid-cols-1"
                  : featuredPosts.length === 2
                  ? "max-w-[680px] sm:grid-cols-2"
                  : "max-w-[1000px] sm:grid-cols-3"
              )}
            >
              {featuredPosts.map((portfolio, idx) => (
                <div
                  key={portfolio.id}
                  className="relative h-full w-[78vw] max-w-[310px] shrink-0 snap-center transition-all duration-300 ease-out sm:w-auto sm:max-w-none lg:group-hover/reel:scale-[0.97] lg:group-hover/reel:opacity-70 lg:hover:!z-20 lg:hover:!scale-[1.055] lg:hover:!-translate-y-2 lg:hover:!opacity-100"
                >
                  <AutoPlayFeedCard
                    portfolio={portfolio}
                    igHandle={igHandle}
                    initialDelayMs={idx * 950}
                    onOrderSimilar={() =>
                      onOpenOrderModal({
                        serviceType:
                          portfolio.media_type === "instastory"
                            ? "instastory"
                            : "feed",
                        quantity: Math.min(
                          20,
                          Math.max(1, portfolio.slide_count || 5)
                        ),
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </SpatialStage4D>

          {/* Subtle Scroll Cue to Full Portfolio Archive */}
          <div className="mt-7 flex justify-center sm:mt-8">
            <a
              href="#portfolio"
              onClick={(e) => {
                const target = document.getElementById("portfolio");
                if (target) {
                  e.preventDefault();
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              aria-label="Gulir ke Portofolio"
              className="group inline-flex flex-col items-center gap-0.5 text-[11px] font-medium tracking-wide text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-zinc-500 dark:hover:text-zinc-200"
            >
              <span>Portofolio</span>
              <ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
            </a>
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
