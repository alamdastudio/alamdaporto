"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Settings2,
  Pencil,
  Trash2,
  Layers,
  Smartphone,
} from "lucide-react";
import {
  Portfolio,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
  PortfolioMediaType,
} from "@/types/database";
import { TiltPortfolioCard } from "@/components/carousel/TiltPortfolioCard";
import { MotionSection } from "@/components/ui/MotionSection";
import { cn } from "@/lib/utils";

interface PortfolioGridSectionProps {
  portfolios: Portfolio[];
  isAdmin?: boolean;
  onOpenUpload?: () => void;
  onEditPortfolio?: (item: Portfolio) => void;
  onDeletePortfolio?: (item: Portfolio) => void;
}

export function PortfolioGridSection({
  portfolios,
  isAdmin = false,
  onOpenUpload,
  onEditPortfolio,
  onDeletePortfolio,
}: PortfolioGridSectionProps) {
  const [activeFormat, setActiveFormat] = useState<"all" | PortfolioMediaType>(
    "all"
  );
  const [activeCategory, setActiveCategory] = useState<
    "Semua" | PortfolioCategory
  >("Semua");

  const filterTabs = useMemo(() => {
    const used = new Set(portfolios.map((p) => p.category));
    const activeOptions = PORTFOLIO_CATEGORY_OPTIONS.filter((opt) =>
      used.has(opt.value)
    );
    const list =
      activeOptions.length > 0
        ? activeOptions
        : PORTFOLIO_CATEGORY_OPTIONS.slice(0, 6);
    return [
      { value: "Semua" as const, label: "Semua" },
      ...list.map((opt) => ({ value: opt.value, label: opt.label })),
    ];
  }, [portfolios]);

  const feedCount = useMemo(
    () => portfolios.filter((p) => (p.media_type || "feed") === "feed").length,
    [portfolios]
  );
  const storyCount = useMemo(
    () => portfolios.filter((p) => p.media_type === "instastory").length,
    [portfolios]
  );

  const filtered = useMemo(() => {
    return portfolios.filter((p) => {
      const itemFormat = p.media_type || "feed";
      const matchFormat =
        activeFormat === "all" || itemFormat === activeFormat;
      const matchCategory =
        activeCategory === "Semua" || p.category === activeCategory;
      return matchFormat && matchCategory;
    });
  }, [portfolios, activeFormat, activeCategory]);

  return (
    <MotionSection
      id="portfolio"
      className="scroll-mt-20 border-t border-black/[0.06] bg-[#F5F5F7] py-14 transition-colors duration-300 dark:border-white/[0.07] dark:bg-[#161617] sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
              Portfolio Feed &amp; Instastory
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-5xl">
              Karya Pilihan Kami.
            </h2>
            <p className="mt-3 text-base text-[#6E6E73] dark:text-zinc-400 sm:text-lg">
              Eksplorasi konsep desain{" "}
              <strong className="font-semibold text-[#1D1D1F] dark:text-zinc-200">
                Feed Carousel
              </strong>{" "}
              dan{" "}
              <strong className="font-semibold text-[#1D1D1F] dark:text-zinc-200">
                Instastory
              </strong>{" "}
              dari berbagai proyek studio.
            </p>
          </div>

          {/* Apple macOS/iOS Segmented Format Switcher */}
          <div className="inline-flex w-full rounded-xl bg-black/[0.06] p-1 dark:bg-white/[0.08] sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveFormat("all")}
              className={cn(
                "flex-1 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:flex-none",
                activeFormat === "all"
                  ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              Semua ({portfolios.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFormat("feed")}
              className={cn(
                "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:flex-none",
                activeFormat === "feed"
                  ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              Feed ({feedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveFormat("instastory")}
              className={cn(
                "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:flex-none",
                activeFormat === "instastory"
                  ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Instastory ({storyCount})
            </button>
          </div>
        </div>

        {/* Admin Direct Posting Bar */}
        {isAdmin && (
          <div className="liquid-glass-card mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <div>
                <p className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                  Mode Admin Aktif: Kelola Feed &amp; Instastory
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
                  Upload karya terbaru dengan berbagai tema &amp; konsep
                  langsung dari sini.
                </p>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={onOpenUpload}
                className="liquid-glass-btn-primary inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white sm:flex-none sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Posting Portfolio Baru
              </button>
              <Link
                href="/admin"
                className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[#1D1D1F] dark:text-white"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Moment / Event Category Filter Bar */}
        <div className="no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-2">
          {filterTabs.map((tab) => {
            const active = tab.value === activeCategory;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveCategory(tab.value)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition-colors duration-150 sm:px-4 sm:py-2 sm:text-[13px]",
                  active
                    ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                    : "border border-black/[0.08] bg-white text-[#424245] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:border-white/10 dark:bg-[#242426] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-black/15 bg-white px-6 py-16 text-center dark:border-white/15 dark:bg-[#242426]">
            <p className="text-lg font-semibold text-[#1D1D1F] dark:text-white">
              Belum ada{" "}
              {activeFormat === "instastory"
                ? "Instastory"
                : activeFormat === "feed"
                ? "Feed Carousel"
                : "portfolio"}{" "}
              di kategori{" "}
              {activeCategory === "Semua" ? "ini" : activeCategory}
            </p>
            <p className="mt-1 text-sm text-[#6E6E73] dark:text-zinc-400">
              Coba pilih kategori atau format lain, atau upload karya baru
              sekarang.
            </p>
            {isAdmin && onOpenUpload && (
              <button
                type="button"
                onClick={onOpenUpload}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold text-white"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <Plus className="h-4 w-4" />
                Posting Portfolio Baru
              </button>
            )}
          </div>
        ) : (
          <motion.div
            layout
            className={cn(
              "mt-8 grid items-start gap-3 sm:gap-5",
              activeFormat === "instastory"
                ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-3 lg:gap-7"
                : "grid-cols-2 md:grid-cols-3 lg:grid-cols-3 lg:gap-7"
            )}
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  <TiltPortfolioCard
                    portfolio={item}
                    storyAspect={activeFormat === "instastory"}
                  />

                  {isAdmin && (
                    <div className="mt-2 flex items-center justify-end gap-1.5 px-1">
                      <button
                        type="button"
                        onClick={() => onEditPortfolio?.(item)}
                        className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-bold text-[#1D1D1F] shadow-sm hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-100 dark:hover:bg-white/10"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePortfolio?.(item)}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3 w-3" />
                        Hapus
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </MotionSection>
  );
}
