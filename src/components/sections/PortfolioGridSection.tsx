"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  Portfolio,
  PORTFOLIO_CATEGORY_GROUPS,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
  PortfolioCategoryGroup,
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
  onOrderTheme?: (category: PortfolioCategory) => void;
}

export function PortfolioGridSection({
  portfolios,
  isAdmin = false,
  onOpenUpload,
  onEditPortfolio,
  onDeletePortfolio,
  onOrderTheme,
}: PortfolioGridSectionProps) {
  const [activeFormat, setActiveFormat] = useState<"all" | PortfolioMediaType>(
    "all"
  );
  const [activeGroup, setActiveGroup] = useState<
    "Semua" | PortfolioCategoryGroup
  >("Semua");
  const [activeCategory, setActiveCategory] = useState<
    "Semua" | PortfolioCategory
  >("Semua");
  const [allThemesOpen, setAllThemesOpen] = useState(false);

  const formatFiltered = useMemo(() => {
    return portfolios.filter((p) => {
      const itemFormat = p.media_type || "feed";
      return activeFormat === "all" || itemFormat === activeFormat;
    });
  }, [portfolios, activeFormat]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<PortfolioCategory, number>();
    for (const p of formatFiltered) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return counts;
  }, [formatFiltered]);

  const visibleThemes = useMemo(() => {
    if (activeGroup === "Semua") {
      return PORTFOLIO_CATEGORY_OPTIONS;
    }
    const found = PORTFOLIO_CATEGORY_GROUPS.find(
      (g) => g.group === activeGroup
    );
    return found ? found.items : PORTFOLIO_CATEGORY_OPTIONS;
  }, [activeGroup]);

  const feedCount = useMemo(
    () => portfolios.filter((p) => (p.media_type || "feed") === "feed").length,
    [portfolios]
  );
  const storyCount = useMemo(
    () => portfolios.filter((p) => p.media_type === "instastory").length,
    [portfolios]
  );

  const filtered = useMemo(() => {
    return formatFiltered.filter((p) => {
      if (activeCategory !== "Semua") {
        return p.category === activeCategory;
      }
      if (activeGroup !== "Semua") {
        const grp = PORTFOLIO_CATEGORY_GROUPS.find(
          (g) => g.group === activeGroup
        );
        return grp ? grp.items.some((item) => item.value === p.category) : true;
      }
      return true;
    });
  }, [formatFiltered, activeGroup, activeCategory]);

  const handleSelectGroup = (nextGroup: "Semua" | PortfolioCategoryGroup) => {
    setActiveGroup(nextGroup);
    setActiveCategory("Semua");
    setAllThemesOpen(false);
  };

  const handleSelectThemeFromDirectory = (
    group: PortfolioCategoryGroup,
    category: PortfolioCategory
  ) => {
    setActiveGroup(group);
    setActiveCategory(category);
    setAllThemesOpen(false);
  };

  return (
    <MotionSection
      id="portfolio"
      className="scroll-mt-16 bg-[#FBFBFD] pb-16 pt-6 transition-colors duration-300 dark:bg-[#1C1C1C] sm:pb-20 sm:pt-8 lg:pb-24 lg:pt-8"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Ultra-Clean Minimalist Apple Gallery Header */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex items-baseline gap-3">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-4xl">
              Portofolio
            </h2>
            <span className="text-xs font-medium tabular-nums text-[#86868B] dark:text-[#8E8E93] sm:text-sm">
              {filtered.length} karya
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end">
            {isAdmin && onOpenUpload && (
              <button
                type="button"
                onClick={onOpenUpload}
                className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Portofolio
              </button>
            )}

            {/* Minimalist Segmented Format Switcher */}
            <div className="inline-flex flex-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07] sm:flex-none">
              <button
                type="button"
                onClick={() => setActiveFormat("all")}
                className={cn(
                  "flex-1 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:flex-none",
                  activeFormat === "all"
                    ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setActiveFormat("feed")}
                className={cn(
                  "flex-1 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:flex-none",
                  activeFormat === "feed"
                    ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                Feed · {feedCount}
              </button>
              <button
                type="button"
                onClick={() => setActiveFormat("instastory")}
                className={cn(
                  "flex-1 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:flex-none",
                  activeFormat === "instastory"
                    ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                Story · {storyCount}
              </button>
            </div>
          </div>
        </div>

        {/* Apple-Style Minimalist Theme Navigation */}
        <div className="mt-4">
          {/* Row 1: Hairline Editorial Group Tabs + 19-Theme Index Toggle */}
          <div className="flex items-center justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div
              role="tablist"
              aria-label="Grup tema desain"
              className="no-scrollbar flex items-center gap-5 overflow-x-auto sm:gap-7"
            >
              {(
                [
                  { id: "Semua" as const, label: "Semua" },
                  ...PORTFOLIO_CATEGORY_GROUPS.map((g) => ({
                    id: g.group,
                    label: g.group,
                  })),
                ] as { id: "Semua" | PortfolioCategoryGroup; label: string }[]
              ).map((tab) => {
                const isSelected = activeGroup === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectGroup(tab.id)}
                    className={cn(
                      "relative shrink-0 cursor-pointer py-3 text-[13px] tracking-[-0.01em] transition-colors duration-200 sm:text-[14px]",
                      isSelected
                        ? "font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]"
                        : "font-normal text-[#6E6E73] hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:text-[#F5F5F7]"
                    )}
                  >
                    {tab.label}
                    {isSelected && (
                      <motion.span
                        layoutId="portfolio-group-underline"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 36,
                        }}
                        className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAllThemesOpen((prev) => !prev)}
              aria-expanded={allThemesOpen}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors duration-150",
                allThemesOpen
                  ? "bg-black/[0.06] text-[#1D1D1F] dark:bg-white/[0.1] dark:text-white"
                  : "text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:bg-white/[0.06] dark:hover:text-white"
              )}
            >
              <span className="hidden sm:inline">
                Semua {PORTFOLIO_CATEGORY_OPTIONS.length} Tema
              </span>
              <span className="sm:hidden">Tema</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  allThemesOpen && "rotate-180"
                )}
              />
            </button>
          </div>

          {/* Progressive Disclosure: Single Airy Sub-Theme Row when a Group is Selected */}
          <AnimatePresence initial={false}>
            {activeGroup !== "Semua" && !allThemesOpen && (
              <motion.div
                key={`sub-${activeGroup}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="no-scrollbar mt-3.5 flex items-center gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
              >
                <button
                  type="button"
                  onClick={() => setActiveCategory("Semua")}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors duration-150",
                    activeCategory === "Semua"
                      ? "bg-[#1D1D1F] font-medium text-white dark:bg-[#F5F5F7] dark:text-[#1D1D1F]"
                      : "font-normal text-[#6E6E73] hover:bg-black/[0.05] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-white/[0.07] dark:hover:text-white"
                  )}
                >
                  Semua
                </button>
                {visibleThemes.map((theme) => {
                  const active = theme.value === activeCategory;
                  const count = categoryCounts.get(theme.value) || 0;
                  return (
                    <button
                      key={theme.value}
                      type="button"
                      onClick={() => setActiveCategory(theme.value)}
                      title={theme.hint}
                      className={cn(
                        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] transition-colors duration-150",
                        active
                          ? "bg-[#1D1D1F] font-medium text-white dark:bg-[#F5F5F7] dark:text-[#1D1D1F]"
                          : "font-normal text-[#6E6E73] hover:bg-black/[0.05] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-white/[0.07] dark:hover:text-white"
                      )}
                    >
                      <span>{theme.label}</span>
                      {count > 0 && (
                        <span
                          className={cn(
                            "text-[11px] tabular-nums",
                            active ? "opacity-70" : "opacity-50"
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Optional Apple-Style 4-Column Typographic Directory (All 19 Themes) */}
          <AnimatePresence initial={false}>
            {allThemesOpen && (
              <motion.div
                key="theme-directory"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 rounded-2xl border border-black/[0.06] bg-white/90 p-5 shadow-apple-card backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1E1E20]/95 sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
                    Pilih dari {PORTFOLIO_CATEGORY_OPTIONS.length} tema desain
                    studio
                  </p>
                  <button
                    type="button"
                    onClick={() => setAllThemesOpen(false)}
                    aria-label="Tutup daftar tema"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.05] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-white/[0.08] dark:hover:text-white sm:h-8 sm:w-8"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
                  {PORTFOLIO_CATEGORY_GROUPS.map((grp) => (
                    <div key={grp.group}>
                      <p className="mb-2 text-[11px] font-semibold tracking-[0.02em] text-[#86868B] dark:text-[#8E8E93]">
                        {grp.group}
                      </p>
                      <ul className="space-y-0.5">
                        {grp.items.map((theme) => {
                          const isSelected = activeCategory === theme.value;
                          const count = categoryCounts.get(theme.value) || 0;
                          return (
                            <li key={theme.value}>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSelectThemeFromDirectory(
                                    grp.group,
                                    theme.value
                                  )
                                }
                                title={theme.hint}
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors duration-150",
                                  isSelected
                                    ? "bg-black/[0.06] font-semibold text-[#1D1D1F] dark:bg-white/[0.1] dark:text-white"
                                    : "text-[#424245] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-[#D1D1D6] dark:hover:bg-white/[0.06] dark:hover:text-white"
                                )}
                              >
                                <span className="truncate">{theme.label}</span>
                                {count > 0 && (
                                  <span className="ml-2 shrink-0 text-[11px] tabular-nums text-[#86868B] dark:text-[#8E8E93]">
                                    {count}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-black/15 bg-white px-6 py-16 text-center dark:border-white/15 dark:bg-[#242426]">
            <p className="text-lg font-semibold text-[#1D1D1F] dark:text-white">
              Belum ada sample{" "}
              {activeFormat === "instastory"
                ? "Instastory"
                : activeFormat === "feed"
                ? "Feed Carousel"
                : "portofolio"}{" "}
              di tema{" "}
              {activeCategory !== "Semua"
                ? activeCategory
                : activeGroup !== "Semua"
                ? activeGroup
                : "ini"}
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6E6E73] dark:text-zinc-400">
              Tema ini tetap tersedia untuk dipesan. Kirim foto mentahmu dan
              kami susun desainnya dari nol sesuai karakter ceritamu.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {onOrderTheme && (
                <button
                  type="button"
                  onClick={() =>
                    onOrderTheme(
                      activeCategory !== "Semua"
                        ? activeCategory
                        : visibleThemes[0]?.value || "Lainnya"
                    )
                  }
                  className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Pesan Tema{" "}
                  {activeCategory !== "Semua"
                    ? activeCategory
                    : activeGroup !== "Semua"
                    ? activeGroup
                    : "Ini"}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveGroup("Semua");
                  setActiveCategory("Semua");
                  setActiveFormat("all");
                }}
                className="cursor-pointer rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:border-white/15 dark:bg-[#1C1C1C] dark:text-zinc-200 dark:hover:bg-white/10"
              >
                Lihat Semua Karya
              </button>
            </div>
          </div>
        ) : (
          <motion.div
            layout
            className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:gap-x-8 lg:gap-y-11"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  <TiltPortfolioCard
                    portfolio={item}
                    storyAspect={activeFormat === "instastory"}
                  />

                  {isAdmin && (
                    <div className="mt-2.5 flex items-center justify-end gap-1.5 px-0.5">
                      <button
                        type="button"
                        onClick={() => onEditPortfolio?.(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[#1D1D1F] shadow-sm transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-100 dark:hover:bg-white/10"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePortfolio?.(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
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
