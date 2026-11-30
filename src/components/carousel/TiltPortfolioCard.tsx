"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Heart,
  Layers,
  MessageCircle,
  Send,
  Smartphone,
} from "lucide-react";
import { getCategoryEmoji, Portfolio } from "@/types/database";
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

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    setTransform({
      rotateX: (0.5 - py) * 12,
      rotateY: (px - 0.5) * 12,
      imgX: (0.5 - px) * 12,
      imgY: (0.5 - py) * 12,
      glareX: px * 100,
      glareY: py * 100,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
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
    <div className="liquid-glass-card overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-0.5 sm:rounded-3xl">
      <div className="perspective-1200">
        <Link
          href={`/portfolio/${portfolio.slug}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `rotateX(${transform.rotateX.toFixed(2)}deg) rotateY(${transform.rotateY.toFixed(
              2
            )}deg)`,
            transition: transform.hovered
              ? "transform 120ms ease-out"
              : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="preserve-3d group relative block overflow-hidden bg-[#0E1526]"
        >
          <div
            className={cn(
              "relative w-full overflow-hidden",
              isStory || storyAspect ? "aspect-[9/16]" : "aspect-[3/4]"
            )}
          >
            {isStory && (
              /* Ambient soft backdrop behind full 9:16 Instastory so no edge is ever cropped */
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={portfolio.cover_image || portfolio.slides[0]}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl"
              />
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={portfolio.cover_image || portfolio.slides[0]}
              alt={portfolio.title}
              loading="lazy"
              decoding="async"
              style={{
                transform: `translate3d(${transform.imgX.toFixed(1)}px, ${transform.imgY.toFixed(
                  1
                )}px, 0) scale(${
                  transform.hovered ? (isStory ? 1.03 : 1.07) : 1.01
                })`,
                transition: transform.hovered
                  ? "transform 160ms ease-out"
                  : "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className={cn(
                "relative h-full w-full will-change-transform",
                isStory ? "object-contain" : "object-cover"
              )}
            />

            {/* Dynamic 3D Light Glare */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: transform.hovered ? 1 : 0,
                background: `radial-gradient(circle at ${transform.glareX}% ${transform.glareY}%, rgba(255,255,255,0.22), transparent 55%)`,
              }}
            />

            {/* Authentic Mini Story Progress Bars on Instastory Cards */}
            {isStory && (
              <div className="pointer-events-none absolute inset-x-2.5 top-2 z-10 flex gap-1">
                {Array.from({
                  length: Math.min(6, Math.max(1, portfolio.slide_count)),
                }).map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-[2.5px] flex-1 rounded-full",
                      i === 0 ? "bg-white" : "bg-white/40"
                    )}
                  />
                ))}
              </div>
            )}

            {/* Top Badges */}
            <div
              className={cn(
                "absolute inset-x-0 flex items-center justify-between gap-1.5 p-2.5 sm:p-3.5",
                isStory ? "top-2.5" : "top-0"
              )}
            >
              <span className="max-w-[66%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#1D1D1F] shadow-sm backdrop-blur-md sm:px-3 sm:text-xs">
                {getCategoryEmoji(portfolio.category)} {portfolio.category}
              </span>

              {isStory ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm sm:text-xs">
                  <Smartphone className="h-3 w-3" />
                  Story · {portfolio.slide_count}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md sm:text-xs">
                  <Layers className="h-3 w-3" />
                  {portfolio.slide_count}
                </span>
              )}
            </div>

            {/* Bottom Gradient + Title */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-12 sm:p-4 sm:pt-16">
              <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-white sm:text-base">
                {portfolio.title}
              </h3>
              <p className="mt-1 hidden text-xs text-white/75 sm:block">
                {isStory
                  ? `Klik untuk lihat ${portfolio.slide_count} frame Instastory →`
                  : `Klik untuk swipe ${portfolio.slide_count} slide →`}
              </p>
            </div>
          </div>
        </Link>
      </div>

      {/* Compact Liquid Glass Instagram-Style Like, Comment, Share & Bookmark Bar */}
      <div className="flex items-center justify-between border-t border-white/60 bg-white/55 px-2.5 py-2 backdrop-blur-xl dark:border-sky-200/10 dark:bg-[#141F38]/60 sm:px-3.5 sm:py-2.5">
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <button
            type="button"
            onClick={handleToggleLike}
            aria-label={liked ? "Batal suka" : "Suka"}
            className={cn(
              "inline-flex items-center gap-1 text-[11px] font-semibold transition-transform active:scale-90 sm:text-xs",
              liked
                ? "text-rose-500"
                : "text-[#424245] hover:text-rose-500 dark:text-zinc-300 dark:hover:text-rose-400"
            )}
          >
            <Heart
              className={cn(
                "h-4 w-4 sm:h-[18px] sm:w-[18px]",
                liked && "fill-rose-500 text-rose-500"
              )}
            />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <Link
            href={`/portfolio/${portfolio.slug}#komentar`}
            aria-label={`Komentar pada ${portfolio.title}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#424245] transition-colors hover:text-[#0071E3] dark:text-zinc-300 dark:hover:text-sky-400 sm:text-xs"
          >
            <MessageCircle className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            <span className="tabular-nums">{portfolio.comments_count || 0}</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            aria-label={`Bagikan ${portfolio.title}`}
            title="Bagikan link portfolio"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#424245] transition-colors hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400 sm:text-xs"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-500 sm:h-[18px] sm:w-[18px]" />
                <span className="hidden text-[10px] text-emerald-600 dark:text-emerald-400 sm:inline">
                  Disalin
                </span>
              </>
            ) : (
              <Send className="h-4 w-4 sm:h-[17px] sm:w-[17px]" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={saved ? "Hapus simpanan" : "Simpan"}
          className={cn(
            "transition-transform active:scale-90",
            saved
              ? "text-[#1D1D1F] dark:text-white"
              : "text-[#86868B] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
          )}
        >
          <Bookmark
            className={cn(
              "h-4 w-4 sm:h-[18px] sm:w-[18px]",
              saved && "fill-current"
            )}
          />
        </button>
      </div>
    </div>
  );
}
