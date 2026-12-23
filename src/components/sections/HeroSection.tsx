"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ChevronDown, Layers } from "lucide-react";
import { Portfolio } from "@/types/database";
import { DarkShowcaseCarousel } from "@/components/carousel/DarkShowcaseCarousel";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";

interface HeroSectionProps {
  featuredPortfolios: Portfolio[];
}

const EYEBROW_SPECIALTIES = [
  "Custom Feed & Instastory",
  "Seamless Carousel Design",
  "Editorial Typography",
  "Moody Cinematic Story",
];

const HERO_LOOP_PHRASES = [
  "Tapi Malas Ribet Editnya?",
  "Biar Kami Racik dari Nol.",
  "Tampil Rapi & Berkelas.",
  "Siap Upload Tanpa Ribet.",
];

const MARQUEE_ITEMS = [
  "100% Custom dari Nol",
  "Seamless Carousel",
  "Editorial Typography",
  "Moody Cinematic",
  "Magazine Layout",
  "Color Grading Studio",
  "Tanpa DP (Bayar Setelah ACC)",
  "Revisi Tanpa Batas",
];

export function HeroSection({ featuredPortfolios }: HeroSectionProps) {
  const { settings } = useSiteSettings();
  const heroRef = useRef<HTMLDivElement>(null);
  const [eyebrowIdx, setEyebrowIdx] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);

  // Smooth Apple Keynote looping eyebrow specialty
  useEffect(() => {
    const timer = window.setInterval(() => {
      setEyebrowIdx((prev) => (prev + 1) % EYEBROW_SPECIALTIES.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  // Smooth Apple Keynote looping headline answers under "Punya Momen Bagus,"
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % HERO_LOOP_PHRASES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  // Mouse-tracked 3D spatial parallax (Apple Vision / Keynote depth)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 22, mass: 0.6 });
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 22, mass: 0.6 });

  const stageRotateY = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);
  const stageRotateX = useTransform(smoothY, [-0.5, 0.5], [3.5, -3.5]);

  const leftCardX = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const leftCardY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);
  const rightCardX = useTransform(smoothX, [-0.5, 0.5], [20, -20]);
  const rightCardY = useTransform(smoothY, [-0.5, 0.5], [14, -14]);

  // Scroll-driven 3D depth transition as user scrolls from Hero to Showcase
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, -48]);
  const heroTextOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0.25]);
  const floatCardsScale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);
  const floatCardsOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        window.matchMedia("(pointer: coarse)").matches)
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleHeroMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Pick up to 4 real featured studio works to orbit in 3D space around the Hero on desktop
  const orbitCards = featuredPortfolios.slice(0, 4);
  const leftTop = orbitCards[0];
  const rightTop = orbitCards[1];
  const leftBottom = orbitCards[2];
  const rightBottom = orbitCards[3];

  return (
    <section className="relative w-full max-w-[100vw] overflow-x-clip bg-[#FBFBFD] transition-colors duration-300 dark:bg-[#1C1C1C]">
      {/* Full-Viewport Interactive 3D Spatial Hero Stage (dynamic dvh for iPhone/Android/iPad Safari) */}
      <div
        id="hero-top"
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="perspective-1200 relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 pb-16 pt-20 sm:px-6 sm:pb-20 sm:pt-28 lg:px-8"
      >
        {/* Dark Mode: Restrained Atmospheric Spotlight */}
        <div
          className="pointer-events-none hidden dark:block"
          aria-hidden="true"
        >
          <div
            className="absolute -top-24 left-1/2 h-[380px] w-[760px] -translate-x-1/2 rounded-full opacity-[0.16] blur-[130px]"
            style={{
              background:
                "radial-gradient(circle, var(--neon-color) 0%, var(--neon-glow-soft) 48%, transparent 74%)",
            }}
          />
        </div>

        {/* Floating 3D portfolio cards flanking the Hero on desktop */}
        {orbitCards.length > 0 && (
          <motion.div
            style={{ scale: floatCardsScale, opacity: floatCardsOpacity }}
            className="pointer-events-none absolute inset-0 mx-auto hidden max-w-[1380px] lg:block"
          >
            {/* Top-Left 3D Card */}
            {leftTop && (
              <motion.div
                style={{ x: leftCardX, y: leftCardY }}
                initial={{ opacity: 0, x: -40, rotateY: 22 }}
                animate={{ opacity: 1, x: 0, rotateY: 16 }}
                transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto absolute left-6 top-[20%] xl:left-12"
              >
                <div className="spatial-float-a">
                  <Link
                    href={`/portfolio/${leftTop.slug}`}
                    style={{
                      transform:
                        "perspective(1000px) rotateY(16deg) rotateX(5deg) rotateZ(-3deg)",
                    }}
                    className={`liquid-glass-card group block overflow-hidden rounded-2xl p-2 transition-transform duration-300 hover:scale-105 ${
                      leftTop.media_type === "instastory"
                        ? "w-[136px] xl:w-[152px]"
                        : "w-[172px] xl:w-[192px]"
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl bg-[#141414] ${
                        leftTop.media_type === "instastory"
                          ? "aspect-[9/16]"
                          : "aspect-[3/4]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leftTop.cover_image || leftTop.slides[0]}
                        alt={leftTop.title}
                        className={`h-full w-full transition-transform duration-500 ${
                          leftTop.media_type === "instastory"
                            ? "object-contain"
                            : "object-cover group-hover:scale-105"
                        }`}
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                        <Layers className="h-2.5 w-2.5" />
                        {leftTop.slide_count}
                      </span>
                    </div>
                    <p className="mt-2 truncate px-1 text-[11px] font-semibold text-[#1D1D1F] dark:text-zinc-200">
                      {leftTop.title}
                    </p>
                  </Link>
                </div>
              </motion.div>
            )}

            {/* Top-Right 3D Card */}
            {rightTop && (
              <motion.div
                style={{ x: rightCardX, y: rightCardY }}
                initial={{ opacity: 0, x: 40, rotateY: -22 }}
                animate={{ opacity: 1, x: 0, rotateY: -16 }}
                transition={{ duration: 0.9, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto absolute right-6 top-[18%] xl:right-12"
              >
                <div className="spatial-float-b">
                  <Link
                    href={`/portfolio/${rightTop.slug}`}
                    style={{
                      transform:
                        "perspective(1000px) rotateY(-16deg) rotateX(5deg) rotateZ(3deg)",
                    }}
                    className={`liquid-glass-card group block overflow-hidden rounded-2xl p-2 transition-transform duration-300 hover:scale-105 ${
                      rightTop.media_type === "instastory"
                        ? "w-[136px] xl:w-[152px]"
                        : "w-[172px] xl:w-[192px]"
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl bg-[#141414] ${
                        rightTop.media_type === "instastory"
                          ? "aspect-[9/16]"
                          : "aspect-[3/4]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={rightTop.cover_image || rightTop.slides[0]}
                        alt={rightTop.title}
                        className={`h-full w-full transition-transform duration-500 ${
                          rightTop.media_type === "instastory"
                            ? "object-contain"
                            : "object-cover group-hover:scale-105"
                        }`}
                      />
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                        <Layers className="h-2.5 w-2.5" />
                        {rightTop.slide_count}
                      </span>
                    </div>
                    <p className="mt-2 truncate px-1 text-[11px] font-semibold text-[#1D1D1F] dark:text-zinc-200">
                      {rightTop.title}
                    </p>
                  </Link>
                </div>
              </motion.div>
            )}

            {/* Bottom-Left Subtle Depth Card */}
            {leftBottom && (
              <motion.div
                style={{ x: rightCardX, y: leftCardY }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 0.82, y: 0 }}
                transition={{ duration: 1, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto absolute bottom-[12%] left-16 xl:left-28"
              >
                <div className="spatial-float-b">
                  <Link
                    href={`/portfolio/${leftBottom.slug}`}
                    style={{
                      transform:
                        "perspective(1000px) rotateY(14deg) rotateX(-6deg) rotateZ(4deg)",
                    }}
                    className={`liquid-glass-card group block overflow-hidden rounded-2xl p-1.5 opacity-90 transition-all duration-300 hover:scale-105 hover:opacity-100 ${
                      leftBottom.media_type === "instastory"
                        ? "w-[106px] xl:w-[118px]"
                        : "w-[134px] xl:w-[148px]"
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl bg-[#141414] ${
                        leftBottom.media_type === "instastory"
                          ? "aspect-[9/16]"
                          : "aspect-[3/4]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leftBottom.cover_image || leftBottom.slides[0]}
                        alt={leftBottom.title}
                        className={`h-full w-full ${
                          leftBottom.media_type === "instastory"
                            ? "object-contain"
                            : "object-cover"
                        }`}
                      />
                    </div>
                  </Link>
                </div>
              </motion.div>
            )}

            {/* Bottom-Right Subtle Depth Card */}
            {rightBottom && (
              <motion.div
                style={{ x: leftCardX, y: rightCardY }}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 0.82, y: 0 }}
                transition={{ duration: 1, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto absolute bottom-[12%] right-16 xl:right-28"
              >
                <div className="spatial-float-a">
                  <Link
                    href={`/portfolio/${rightBottom.slug}`}
                    style={{
                      transform:
                        "perspective(1000px) rotateY(-14deg) rotateX(-6deg) rotateZ(-4deg)",
                    }}
                    className={`liquid-glass-card group block overflow-hidden rounded-2xl p-1.5 opacity-90 transition-all duration-300 hover:scale-105 hover:opacity-100 ${
                      rightBottom.media_type === "instastory"
                        ? "w-[106px] xl:w-[118px]"
                        : "w-[134px] xl:w-[148px]"
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl bg-[#141414] ${
                        rightBottom.media_type === "instastory"
                          ? "aspect-[9/16]"
                          : "aspect-[3/4]"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={rightBottom.cover_image || rightBottom.slides[0]}
                        alt={rightBottom.title}
                        className={`h-full w-full ${
                          rightBottom.media_type === "instastory"
                            ? "object-contain"
                            : "object-cover"
                        }`}
                      />
                    </div>
                  </Link>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Center kinetic typography block with cursor tilt */}
        <motion.div
          style={{
            rotateX: stageRotateX,
            rotateY: stageRotateY,
            y: heroTextY,
            opacity: heroTextOpacity,
            transformStyle: "preserve-3d",
          }}
          className="relative z-10 mx-auto w-full min-w-0 max-w-3xl text-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 flex flex-col items-center justify-center gap-2"
          >
            <span className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#86868B] dark:text-zinc-400 sm:text-[11px] sm:tracking-[0.28em]">
              {settings.brand_name || "ALAMDA CREACTIVE STUDIO"}
            </span>

            <span
              aria-hidden="true"
              className="h-px w-14 bg-gradient-to-r from-transparent via-black/15 to-transparent dark:via-white/20"
            />

            <span className="perspective-1200 relative inline-flex h-[1.5em] items-center justify-center overflow-hidden text-[13px] font-medium tracking-[0.01em] sm:text-sm">
              <AnimatePresence mode="wait">
                <motion.span
                  key={EYEBROW_SPECIALTIES[eyebrowIdx]}
                  initial={{
                    opacity: 0,
                    y: 10,
                    filter: "blur(4px)",
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    filter: "blur(4px)",
                  }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="hero-gradient-text inline-block bg-clip-text font-semibold text-transparent"
                >
                  {EYEBROW_SPECIALTIES[eyebrowIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-5xl sm:leading-[1.08] md:text-6xl lg:text-[66px]"
          >
            <span className="block">Punya Momen Bagus,</span>
            <span className="perspective-1200 relative mt-1 block min-h-[2.25em] overflow-hidden sm:min-h-[1.22em]">
              <AnimatePresence mode="wait">
                <motion.span
                  key={HERO_LOOP_PHRASES[phraseIdx]}
                  initial={{
                    opacity: 0,
                    y: 26,
                    rotateX: -36,
                    filter: "blur(6px)",
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    rotateX: 0,
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    y: -26,
                    rotateX: 36,
                    filter: "blur(6px)",
                  }}
                  transition={{
                    duration: 0.6,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="hero-gradient-text inline-block bg-clip-text text-transparent"
                >
                  {HERO_LOOP_PHRASES[phraseIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-4 max-w-[34ch] text-[15px] font-normal leading-[1.65] tracking-[-0.01em] text-[#6E6E73] [text-wrap:balance] dark:text-[#A1A1A6] sm:mt-6 sm:max-w-[600px] sm:text-[17px] md:max-w-[660px] md:text-[18px] md:leading-[1.6]"
          >
            Feed estetik bukan hanya milik yang jago desain. Kirim foto
            mentahmu, kami susun dari nol agar setiap cerita tampil rapi dan
            berkelas.
          </motion.p>

          {/* Crisp Apple Action Pair (44px+ touch targets on HP & iPad) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:gap-3.5"
          >
            <a
              href="#portfolio"
              onClick={(e) => {
                const target = document.getElementById("portfolio");
                if (target) {
                  e.preventDefault();
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              className="liquid-glass-btn-primary inline-flex min-h-[46px] w-full max-w-[280px] items-center justify-center rounded-full px-7 py-3.5 text-sm font-medium text-white sm:w-auto sm:max-w-none sm:text-[15px]"
            >
              Lihat Portofolio
            </a>

            <a
              href="#harga"
              onClick={(e) => {
                const target = document.getElementById("harga");
                if (target) {
                  e.preventDefault();
                  target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              className="liquid-glass-pill inline-flex min-h-[46px] w-full max-w-[280px] items-center justify-center rounded-full px-7 py-3.5 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] sm:w-auto sm:max-w-none sm:text-[15px]"
            >
              Lihat Daftar Harga
            </a>
          </motion.div>
        </motion.div>

        {/* Seamless Infinite Apple Kinetic Text Loop (outside preserve-3d so iOS Safari never expands Hero width) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.32 }}
          className="apple-marquee-mask relative z-10 mx-auto mt-9 w-full max-w-[calc(100vw-2rem)] overflow-hidden py-1 sm:max-w-2xl"
          aria-label="Keunggulan layanan ALAMDA CREACTIVE STUDIO"
        >
          <div className="apple-marquee-track items-center gap-6 text-xs font-medium tracking-wide text-[#6E6E73] dark:text-zinc-400">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex shrink-0 items-center gap-6"
              >
                <span>{item}</span>
                <span
                  aria-hidden="true"
                  className="h-1 w-1 rounded-full bg-black/20 dark:bg-white/25"
                />
              </span>
            ))}
          </div>
        </motion.div>

        {/* Subtle Animated Apple Scroll Cue to Centered Highlighted Showcase */}
        {featuredPortfolios.length > 0 && (
          <motion.a
            href="#showcase"
            onClick={(e) => {
              const target = document.getElementById("showcase");
              if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            aria-label="Gulir ke Highlighted Showcase"
            className="group absolute bottom-6 left-1/2 z-20 inline-flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-medium tracking-wide text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-zinc-500 dark:hover:text-zinc-200 sm:bottom-8"
          >
            <span>Highlighted Showcase</span>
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
        )}
      </div>

      {/* Dedicated Full-Stage 3D Spatial Highlighted Showcase Carousel */}
      {featuredPortfolios.length > 0 && (
        <DarkShowcaseCarousel portfolios={featuredPortfolios} />
      )}
    </section>
  );
}
