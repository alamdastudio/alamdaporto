"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Grid3X3,
  Plus,
  Settings2,
  Pencil,
  Trash2,
  Layers,
  Smartphone,
} from "lucide-react";
import {
  getCategoryEmoji,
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

const FILTER_TABS: { value: "Semua" | PortfolioCategory; label: string }[] = [
  { value: "Semua", label: "Semua" },
  ...PORTFOLIO_CATEGORY_OPTIONS.map((opt) => ({
    value: opt.value,
    label: `${opt.emoji} ${opt.label}`,
  })),
];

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
      className="scroll-mt-24 bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
              <Grid3X3 className="h-4 w-4" />
              <span>Portfolio Feed &amp; Instastory</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-5xl">
              Karya Pilihan Kami.
            </h2>
            <p className="mt-3 text-base text-[#6E6E73] dark:text-zinc-400 sm:text-lg">
              Lihat beragam konsep desain{" "}
              <strong className="text-[#1D1D1F] dark:text-zinc-200">
                Feed Carousel
              </strong>{" "}
              maupun{" "}
              <strong className="text-[#1D1D1F] dark:text-zinc-200">
                Instastory Kekinian
              </strong>
              . Tap kartu mana saja untuk preview 3D!
            </p>
          </div>

          {/* Apple Liquid Glass Segmented Format Switcher */}
          <div className="liquid-glass-pill inline-flex w-full rounded-full p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveFormat("all")}
              className={cn(
                "flex-1 rounded-full px-4 py-2 text-xs font-bold transition-all sm:flex-none",
                activeFormat === "all"
                  ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1D1D1F]"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              Semua ({portfolios.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFormat("feed")}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:flex-none",
                activeFormat === "feed"
                  ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1D1D1F]"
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
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:flex-none",
                activeFormat === "instastory"
                  ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-sm"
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
          <div className="liquid-glass-card mt-6 flex flex-col items-start justify-between gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
              <div>
                <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                  Mode Admin Aktif — Posting Feed atau Instastory ✨
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
                  Upload karya terbaru dengan berbagai tema &amp; konsep
                  langsung tanpa edit kode.
                </p>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110 active:scale-95 sm:flex-none sm:text-sm"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <Plus className="h-4 w-4" />
                Posting Portfolio Baru
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black/10 bg-[#F5F5F7] px-4 py-2.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-black/10 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Moment / Event Category Filter Pills */}
        <div className="no-scrollbar mt-7 flex items-center gap-2 overflow-x-auto pb-2">
          {FILTER_TABS.map((tab) => {
            const active = tab.value === activeCategory;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveCategory(tab.value)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:px-5 sm:py-2.5 sm:text-sm",
                  active
                    ? "liquid-glass-btn-primary text-white"
                    : "liquid-glass-pill text-[#1D1D1F]/80 hover:scale-[1.02] hover:text-[#1D1D1F] dark:text-slate-200 dark:hover:text-white"
                )}
                style={
                  active
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-black/15 bg-white px-6 py-16 text-center dark:border-white/15 dark:bg-[#141417]">
            <p className="text-lg font-semibold text-[#1D1D1F] dark:text-white">
              Belum ada{" "}
              {activeFormat === "instastory"
                ? "Instastory"
                : activeFormat === "feed"
                ? "Feed Carousel"
                : "portfolio"}{" "}
              di kategori{" "}
              {activeCategory === "Semua"
                ? "ini"
                : `${getCategoryEmoji(activeCategory)} ${activeCategory}`}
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
