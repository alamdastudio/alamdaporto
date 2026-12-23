"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Heart,
  Layers,
  MessageCircle,
  Send,
  Smartphone,
} from "lucide-react";
import { Portfolio } from "@/types/database";
import {
  emitLikeSync,
  isPortfolioLiked,
  isPortfolioSaved,
  LIKE_SYNC_EVENT,
  setPortfolioLikedLocal,
  sharePortfolioLink,
  togglePortfolioSavedLocal,
} from "@/lib/social-client";
import { cn } from "@/lib/utils";

interface TiltPortfolioCardProps {
  portfolio: Portfolio;
  storyAspect?: boolean;
}

export function TiltPortfolioCard({
  portfolio,
  storyAspect = false,
}: TiltPortfolioCardProps) {
  const isStory = portfolio.media_type === "instastory";
  const slides = useMemo(() => {
    if (Array.isArray(portfolio.slides) && portfolio.slides.length > 0) {
      return portfolio.slides;
    }
    return portfolio.cover_image ? [portfolio.cover_image] : [];
  }, [portfolio.slides, portfolio.cover_image]);

  const totalSlides = slides.length;
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(portfolio.likes_count || 0);
  const [likePending, setLikePending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const [transform, setTransform] = useState({
    rotateX: 0,
    rotateY: 0,
    imgX: 0,
    imgY: 0,
    glareX: 50,
    glareY: 50,
    hovered: false,
  });

  // Auto-animate sliding through carousel frames when cursor hovers over the card
  useEffect(() => {
    if (!isHovering || totalSlides <= 1) {
      setActiveSlide(0);
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let intervalId: number | null = null;
    const firstStepTimer = window.setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
      intervalId = window.setInterval(() => {
        setActiveSlide((prev) => (prev + 1) % totalSlides);
      }, 1650);
    }, 450);

    return () => {
      window.clearTimeout(firstStepTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [isHovering, totalSlides]);

  useEffect(() => {
    setLiked(isPortfolioLiked(portfolio.id));
    setSaved(isPortfolioSaved(portfolio.id));
    setLikesCount(portfolio.likes_count || 0);

    const onSync = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          portfolioId: string;
          liked: boolean;
          likesCount: number;
        }>
      ).detail;
      if (detail && detail.portfolioId === portfolio.id) {
        setLiked(detail.liked);
        setLikesCount(detail.likesCount);
      }
    };

    window.addEventListener(LIKE_SYNC_EVENT, onSync);
    return () => window.removeEventListener(LIKE_SYNC_EVENT, onSync);
  }, [portfolio.id, portfolio.likes_count]);

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (likePending) return;

    const nextLiked = !liked;
    const optimisticCount = Math.max(0, likesCount + (nextLiked ? 1 : -1));
    setLiked(nextLiked);
    setLikesCount(optimisticCount);
    setPortfolioLikedLocal(portfolio.id, nextLiked);
    emitLikeSync(portfolio.id, nextLiked, optimisticCount);
    setLikePending(true);

    try {
      const res = await fetch(`/api/portfolios/${portfolio.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: nextLiked ? "like" : "unlike" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { likes_count?: number };
        if (typeof data.likes_count === "number") {
          setLikesCount(data.likes_count);
          emitLikeSync(portfolio.id, nextLiked, data.likes_count);
        }
      }
    } catch {
      // Keep optimistic value
    } finally {
      setLikePending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await sharePortfolioLink(portfolio.title, portfolio.slug);
    if (res === "copied" || res === "shared") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSaved(togglePortfolioSavedLocal(portfolio.id));
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    setTransform({
      rotateX: (0.5 - py) * 12,
      rotateY: (px - 0.5) * 12,
      imgX: (0.5 - px) * 10,
      imgY: (0.5 - py) * 10,
      glareX: px * 100,
      glareY: py * 100,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setTransform({
      rotateX: 0,
      rotateY: 0,
      imgX: 0,
      imgY: 0,
      glareX: 50,
      glareY: 50,
      hovered: false,
    });
  };

  return (
    <article className="group flex flex-col">
      {/* Unobstructed Minimalist Artwork Frame (3:4 = 1080x1440 Feed, 9:16 = 1080x1920 Story) */}
      <div className="perspective-1200">
        <Link
          href={`/portfolio/${portfolio.slug}`}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `rotateX(${transform.rotateX.toFixed(2)}deg) rotateY(${transform.rotateY.toFixed(
              2
            )}deg)`,
            transition: transform.hovered
              ? "transform 140ms ease-out"
              : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="preserve-3d relative block overflow-hidden rounded-[20px] bg-[#141414] ring-1 ring-black/[0.06] transition-shadow duration-300 group-hover:shadow-[0_20px_48px_-20px_rgba(0,0,0,0.28)] dark:ring-white/[0.08] dark:group-hover:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.75)] sm:rounded-[24px]"
        >
          <div
            className={cn(
              "relative w-full overflow-hidden",
              isStory || storyAspect ? "aspect-[9/16]" : "aspect-[3/4]"
            )}
          >
            {/* Smooth Auto-Sliding Horizontal Track on Hover */}
            <div
              className="relative h-full w-full will-change-transform"
              style={{
                transform: `translate3d(${
                  isStory ? 0 : transform.imgX.toFixed(1)
                }px, ${isStory ? 0 : transform.imgY.toFixed(1)}px, 0) scale(${
                  transform.hovered && !isStory ? 1.03 : 1
                })`,
                transition: transform.hovered
                  ? "transform 180ms ease-out"
                  : "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <motion.div
                className="flex h-full w-full"
                animate={{ x: `-${activeSlide * 100}%` }}
                transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
              >
                {slides.map((src, idx) => (
                  <div
                    key={`${portfolio.id}-card-slide-${idx}`}
                    className="relative h-full w-full shrink-0 overflow-hidden bg-[#111113]"
                  >
                    {isStory && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                      />
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={
                        idx === 0
                          ? portfolio.title
                          : `${portfolio.title} slide ${idx + 1}`
                      }
                      loading={idx === 0 ? "lazy" : "eager"}
                      decoding="async"
                      draggable={false}
                      className={cn(
                        "relative h-full w-full",
                        isStory ? "object-contain" : "object-cover"
                      )}
                    />
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Subtle 3D Specular Sheen */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: transform.hovered ? 0.85 : 0,
                background: `radial-gradient(circle at ${transform.glareX}% ${transform.glareY}%, rgba(255,255,255,0.16), transparent 55%)`,
              }}
            />

            {/* Hairline Progress Bars (revealed live on hover for multi-slide works & subtle on Story) */}
            {totalSlides > 1 && (isStory || isHovering) && (
              <div className="pointer-events-none absolute inset-x-3 top-2.5 z-20 flex gap-1">
                {slides.slice(0, 10).map((_, i) => {
                  const isActive = i === activeSlide % Math.min(10, totalSlides);
                  const isPast = i < activeSlide % Math.min(10, totalSlides);
                  return (
                    <span
                      key={i}
                      className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/35 backdrop-blur-sm"
                    >
                      <span
                        className={cn(
                          "block h-full rounded-full bg-white transition-all duration-300",
                          isActive || isPast ? "w-full" : "w-0"
                        )}
                      />
                    </span>
                  );
                })}
              </div>
            )}

            {/* Single Quiet Top-Right Counter Pill (never obscures the artwork) */}
            <div
              className={cn(
                "pointer-events-none absolute right-2.5 z-10 sm:right-3",
                isStory || isHovering ? "top-4" : "top-2.5 sm:top-3"
              )}
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-medium tabular-nums text-white backdrop-blur-md">
                {isStory ? (
                  <Smartphone className="h-3 w-3 opacity-85" />
                ) : (
                  <Layers className="h-3 w-3 opacity-85" />
                )}
                {isHovering && totalSlides > 1
                  ? `${activeSlide + 1}/${totalSlides}`
                  : portfolio.slide_count}
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Minimalist Editorial Metadata & Quiet Inline Actions Below Artwork */}
      <div className="mt-3 px-0.5">
        <Link href={`/portfolio/${portfolio.slug}`} className="block min-w-0">
          <h3 className="truncate text-[13.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] transition-opacity group-hover:opacity-75 dark:text-[#F5F5F7] sm:text-[15px]">
            {portfolio.title}
          </h3>
        </Link>

        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="truncate text-[11.5px] text-[#6E6E73] dark:text-[#8E8E93] sm:text-xs">
            {portfolio.category}
          </p>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleToggleLike}
              aria-label={liked ? "Batal suka" : "Suka"}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium transition-colors active:scale-90 sm:text-xs",
                liked
                  ? "text-rose-500"
                  : "text-[#86868B] hover:text-rose-500 dark:text-[#8E8E93] dark:hover:text-rose-400"
              )}
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5 sm:h-4 sm:w-4",
                  liked && "fill-rose-500 text-rose-500"
                )}
              />
              <span className="tabular-nums">{likesCount}</span>
            </button>

            <Link
              href={`/portfolio/${portfolio.slug}#komentar`}
              aria-label={`Komentar pada ${portfolio.title}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:text-white sm:text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="tabular-nums">{portfolio.comments_count || 0}</span>
            </Link>

            <button
              type="button"
              onClick={handleShare}
              aria-label={`Bagikan ${portfolio.title}`}
              title="Bagikan"
              className="inline-flex cursor-pointer items-center text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500 sm:h-4 sm:w-4" />
              ) : (
                <Send className="h-3.5 w-3.5 sm:h-3.5 sm:w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleSave}
              aria-label={saved ? "Hapus simpanan" : "Simpan"}
              className={cn(
                "cursor-pointer transition-colors active:scale-90",
                saved
                  ? "text-[#1D1D1F] dark:text-white"
                  : "text-[#86868B] hover:text-[#1D1D1F] dark:text-[#8E8E93] dark:hover:text-white"
              )}
            >
              <Bookmark
                className={cn(
                  "h-3.5 w-3.5 sm:h-4 sm:w-4",
                  saved && "fill-current"
                )}
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
