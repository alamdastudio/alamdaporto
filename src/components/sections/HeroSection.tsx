"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Portfolio } from "@/types/database";
import { DarkShowcaseCarousel } from "@/components/carousel/DarkShowcaseCarousel";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";

interface HeroSectionProps {
  featuredPortfolios: Portfolio[];
}

export function HeroSection({ featuredPortfolios }: HeroSectionProps) {
  const { settings } = useSiteSettings();

  return (
    <section className="relative overflow-hidden bg-transparent pt-28 sm:pt-36">
      {/* Living Atmospheric Refraction Orbs (Light & Dark) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[440px] w-[820px] -translate-x-1/2 rounded-full opacity-35 blur-3xl dark:opacity-45"
        style={{
          background:
            "radial-gradient(circle, var(--accent-color) 0%, rgba(99,102,241,0.34) 45%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[6%] top-20 h-[260px] w-[320px] rounded-full bg-sky-300/30 blur-[100px] dark:bg-sky-400/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[6%] top-16 h-[280px] w-[340px] rounded-full bg-indigo-300/25 blur-[110px] dark:bg-indigo-500/25"
      />

      {/* Clean Centered Apple Liquid Glass Hero Block */}
      <div className="relative mx-auto max-w-4xl px-4 pb-16 text-center sm:px-6 sm:pb-20 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass-pill mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[#1D1D1F] dark:text-sky-100 sm:text-sm"
        >
          <span
            className="h-2 w-2 rounded-full shadow-[0_0_8px_var(--accent-color)]"
            style={{ backgroundColor: "var(--accent-color)" }}
          />
          <span>
            {settings.studio_subtitle || "Daooo | Aesthetic Visuals Studio"} ·
            Custom Feed &amp; Instastory
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="text-4xl font-bold tracking-[-0.04em] text-[#1D1D1F] dark:text-white sm:text-6xl sm:leading-[1.06] lg:text-[66px]"
        >
          Punya Momen Bagus,
          <br />
          <span className="bg-gradient-to-r from-[#52525B] via-[#64748B] to-[#3B82F6] bg-clip-text text-transparent dark:from-slate-300 dark:via-sky-200 dark:to-indigo-300">
            Tapi Malas Ribet Editnya?
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#52525B] dark:text-slate-300 sm:text-xl"
        >
          Tenang, feed estetik bukan cuma milik yang jago desain. Serahkan foto
          mentahmu, kami racik dari nol biar setiap ceritamu tampil maksimal.
        </motion.p>

        {/* Crisp Apple Liquid Glass Pill CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
        >
          <a
            href="#portfolio"
            className="liquid-glass-btn-primary group inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-base font-semibold text-white transition-all hover:scale-[1.02] active:scale-[0.98] sm:w-auto"
          >
            <span>Lihat Portfolio</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </a>

          <a
            href="#harga"
            className="liquid-glass-pill inline-flex w-full items-center justify-center rounded-full px-7 py-3.5 text-base font-semibold text-[#1D1D1F] transition-all hover:scale-[1.02] active:scale-[0.98] dark:text-white sm:w-auto"
          >
            Lihat Daftar Harga
          </a>
        </motion.div>

        {/* Subtle Apple Micro-Trust */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.32 }}
          className="mt-7 text-xs font-medium text-[#6E6E73] dark:text-slate-400"
        >
          ✓ 100% Custom dari Nol &nbsp;·&nbsp; Tanpa DP (Bayar Setelah ACC)
          &nbsp;·&nbsp; Revisi Tanpa Batas
        </motion.p>
      </div>

      {/* Full-Width Liquid Glass Motion Graphic Showcase Carousel */}
      {featuredPortfolios.length > 0 && (
        <DarkShowcaseCarousel portfolios={featuredPortfolios} />
      )}
    </section>
  );
}
