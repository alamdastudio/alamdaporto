"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Instagram,
  Layers,
  BadgeCheck,
  Sparkles,
  Share2,
  Check,
  Palette,
  Heart,
  MessageCircle,
  Bookmark,
  Send,
  Trash2,
} from "lucide-react";
import {
  getCategoryEmoji,
  Portfolio,
  PortfolioComment,
} from "@/types/database";
import { SeamlessCarousel3D } from "@/components/carousel/SeamlessCarousel3D";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { buildWhatsAppUrl, cn, formatDateId } from "@/lib/utils";
import {
  emitLikeSync,
  isPortfolioLiked,
  isPortfolioSaved,
  setPortfolioLikedLocal,
  sharePortfolioLink,
  togglePortfolioSavedLocal,
} from "@/lib/social-client";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";

interface PortfolioDetailClientProps {
  initialPortfolio: Portfolio | null;
  initialComments?: PortfolioComment[];
  isAdmin?: boolean;
  slug: string;
}

function formatCommentDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Baru saja";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hr lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function PortfolioDetailClient({
  initialPortfolio,
  initialComments = [],
  isAdmin = false,
}: PortfolioDetailClientProps) {
  const { settings } = useSiteSettings();
  const portfolio = initialPortfolio;

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState<number>(
    portfolio?.likes_count || 0
  );
  const [likePending, setLikePending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");

  const [comments, setComments] = useState<PortfolioComment[]>(initialComments);
  const [authorName, setAuthorName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");

  const commentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!portfolio) return;
    setLiked(isPortfolioLiked(portfolio.id));
    setSaved(isPortfolioSaved(portfolio.id));
    setLikesCount(portfolio.likes_count || 0);
  }, [portfolio]);

  if (!portfolio) {
    return (
      <div className="flex min-h-screen flex-col bg-white dark:bg-[#1C1C1C]">
        <Navbar />
        <main className="mx-auto flex flex-1 max-w-xl flex-col items-center justify-center px-4 py-32 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F5F7] text-[#1D1D1F] dark:bg-white/[0.08] dark:text-zinc-200">
            <Layers className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#1D1D1F] dark:text-white">
            Portofolio Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-[#6E6E73] dark:text-zinc-400">
            Mungkin portofolio ini sudah dihapus atau dipindahkan ke draft.
          </p>
          <Link
            href="/#portfolio"
            className="mt-6 rounded-full px-6 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--accent-color)" }}
          >
            ← Kembali ke Portofolio
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const isStory = portfolio.media_type === "instastory";
  const waMessage = isStory
    ? `Halo, saya tertarik bikin Instastory seperti ${portfolio.title}`
    : `Halo, saya tertarik bikin desain feed seperti ${portfolio.title}`;
  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, waMessage);

  const handleToggleLike = async () => {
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
      // Keep optimistic value if offline
    } finally {
      setLikePending(false);
    }
  };

  const handleToggleSave = () => {
    const nextSaved = togglePortfolioSavedLocal(portfolio.id);
    setSaved(nextSaved);
  };

  const handleShare = async () => {
    const result = await sharePortfolioLink(portfolio.title, portfolio.slug);
    if (result === "copied") {
      setShareFeedback("Link disalin");
      window.setTimeout(() => setShareFeedback(""), 2200);
    } else if (result === "shared") {
      setShareFeedback("Dibagikan");
      window.setTimeout(() => setShareFeedback(""), 2200);
    }
  };

  const handleFocusComment = () => {
    const el = document.getElementById("komentar");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => commentInputRef.current?.focus(), 250);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = authorName.trim();
    const trimmedContent = commentText.trim();

    if (!trimmedName || !trimmedContent) {
      setCommentError("Nama dan isi komentar wajib diisi ya.");
      return;
    }

    setCommentError("");
    setCommentSubmitting(true);
    try {
      const res = await fetch(`/api/portfolios/${portfolio.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: trimmedName,
          content: trimmedContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error || "Gagal mengirim komentar.");
        return;
      }

      setComments((prev) => [data as PortfolioComment, ...prev]);
      setCommentText("");
    } catch {
      setCommentError("Terjadi kesalahan jaringan. Coba lagi ya.");
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const confirmed = window.confirm("Hapus komentar ini?");
    if (!confirmed) return;

    const res = await fetch(
      `/api/portfolios/${portfolio.id}/comments?commentId=${encodeURIComponent(
        commentId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 pb-20 pt-20 sm:px-6 sm:pt-28 lg:px-8">
        {/* Top Navigation Row */}
        <div className="mb-4 flex items-center justify-between sm:mb-6">
          <Link
            href="/#portfolio"
            className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-all hover:scale-[1.02] dark:text-white sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Portofolio
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#52525B] transition-all hover:scale-[1.02] hover:text-[#1D1D1F] dark:text-slate-200 dark:hover:text-white"
          >
            {shareFeedback ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                {shareFeedback}
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Bagikan
              </>
            )}
          </button>
        </div>

        {/* Instagram-Native Portfolio Preview Container */}
        <div className="liquid-glass-card overflow-hidden rounded-[24px] p-3 sm:rounded-[28px] sm:p-7">
          <div className="grid items-start gap-7 lg:grid-cols-12 lg:gap-10">
            {/* Left: Authentic Instagram Feed / Story Post Frame */}
            <div
              className={cn(
                "mx-auto w-full lg:col-span-6",
                isStory ? "max-w-[300px] sm:max-w-[320px]" : "max-w-[356px] sm:max-w-[392px]"
              )}
            >
              <div className="overflow-hidden rounded-[20px] border border-black/[0.08] bg-white shadow-[0_16px_44px_-18px_rgba(15,23,42,0.16)] dark:border-white/[0.1] dark:bg-[#141416]">
                {/* Authentic IG Post Header (Always ABOVE media like Instagram) */}
                {!isStory && (
                  <div className="flex items-center justify-between gap-2.5 border-b border-black/[0.06] px-3.5 py-2.5 dark:border-white/[0.07]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo/daofeed-avatar.webp"
                        alt="Logo ALAMDA CREACTIVE STUDIO"
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15"
                      />
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-center gap-1 text-[13px] font-bold text-[#1D1D1F] dark:text-white">
                          <span className="truncate">
                            {(settings.instagram_handle || "@daofeed.in").replace(
                              /^@/,
                              ""
                            )}
                          </span>
                          <BadgeCheck
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: "var(--accent-color)" }}
                          />
                        </div>
                        <p className="truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
                          {portfolio.category}
                        </p>
                      </div>
                    </div>

                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-color)",
                      }}
                    >
                      {portfolio.slide_count} Slide
                    </span>
                  </div>
                )}

                {/* Media Carousel */}
                <div className={cn(isStory && "p-2.5")}>
                  <SpatialCard3D intensity="subtle" glare={false}>
                    <SeamlessCarousel3D
                      slides={portfolio.slides}
                      title={portfolio.title}
                      mediaType={portfolio.media_type}
                      designConcept={portfolio.design_concept}
                      instagramMode={!isStory}
                      priorityFirst
                      showPanoramaStrip={false}
                    />
                  </SpatialCard3D>
                </div>

                {/* Authentic Instagram Action Bar + Likes + Caption Snippet */}
                <div className="px-3.5 pb-3.5 pt-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={handleToggleLike}
                        aria-label={liked ? "Batal suka" : "Sukai karya ini"}
                        className={cn(
                          "group inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold transition-transform active:scale-90",
                          liked
                            ? "text-rose-500"
                            : "text-[#1D1D1F] hover:text-rose-500 dark:text-white dark:hover:text-rose-400"
                        )}
                      >
                        <Heart
                          className={cn(
                            "h-[22px] w-[22px] transition-transform duration-200 group-hover:scale-110",
                            liked && "fill-rose-500 text-rose-500"
                          )}
                          strokeWidth={1.9}
                        />
                        {likesCount > 0 && (
                          <span className="tabular-nums">{likesCount}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleFocusComment}
                        aria-label="Tulis komentar"
                        className="group inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#1D1D1F] transition-colors hover:text-[#0071E3] dark:text-white dark:hover:text-sky-400"
                      >
                        <MessageCircle
                          className="h-[22px] w-[22px] transition-transform duration-200 group-hover:scale-110"
                          strokeWidth={1.9}
                        />
                        {comments.length > 0 && (
                          <span className="tabular-nums">{comments.length}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleShare}
                        aria-label="Bagikan karya ini"
                        className="group inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#1D1D1F] transition-colors hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400"
                      >
                        {shareFeedback ? (
                          <Check className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Send
                            className="h-[20px] w-[20px] transition-transform duration-200 group-hover:scale-110"
                            strokeWidth={1.9}
                          />
                        )}
                        {shareFeedback && (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">
                            {shareFeedback}
                          </span>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleSave}
                      aria-label={saved ? "Hapus dari tersimpan" : "Simpan karya"}
                      className={cn(
                        "cursor-pointer transition-transform active:scale-90",
                        saved
                          ? "text-[#1D1D1F] dark:text-white"
                          : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                      )}
                    >
                      <Bookmark
                        className={cn("h-[22px] w-[22px]", saved && "fill-current")}
                        strokeWidth={1.9}
                      />
                    </button>
                  </div>

                  <p className="mt-2 text-[12px] font-semibold text-[#1D1D1F] dark:text-zinc-200">
                    {likesCount === 0
                      ? "Jadilah yang pertama menyukai karya ini"
                      : `${likesCount.toLocaleString("id-ID")} suka`}
                    {comments.length > 0 && (
                      <span className="font-normal text-[#86868B] dark:text-zinc-400">
                        {" "}
                        · {comments.length} komentar
                      </span>
                    )}
                  </p>

                  {!isStory && (
                    <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-[#424245] dark:text-zinc-300">
                      <span className="mr-1.5 font-semibold text-[#1D1D1F] dark:text-white">
                        {(settings.instagram_handle || "@daofeed.in").replace(
                          /^@/,
                          ""
                        )}
                      </span>
                      {portfolio.title}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Post Details, Comments & Conversion CTAs */}
            <div className="flex flex-col justify-between lg:col-span-6 lg:py-1">
              <div>
                {/* IG Author Header */}
                <div className="flex items-center justify-between border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo/daofeed-avatar.webp"
                      alt="Logo ALAMDA CREACTIVE STUDIO"
                      className="h-11 w-11 rounded-full object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/15"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-[#1D1D1F] dark:text-white">
                        <span>
                          {(settings.instagram_handle || "@daofeed.in").replace(
                            /^@/,
                            ""
                          )}
                        </span>
                        <BadgeCheck
                          className="h-4 w-4"
                          style={{ color: "var(--accent-color)" }}
                        />
                      </div>
                      <p className="text-xs text-[#86868B] dark:text-zinc-400">
                        {isStory ? "Instastory Kekinian" : "Feed Carousel Estetik"}
                      </p>
                    </div>
                  </div>
                  <span
                    className="rounded-full px-3.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-color)",
                    }}
                  >
                    {getCategoryEmoji(portfolio.category)} {portfolio.category}
                  </span>
                </div>

                {/* Title & Caption */}
                <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
                  {portfolio.title}
                </h1>

                {portfolio.design_concept && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-[#424245] dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300">
                    <Palette className="h-3.5 w-3.5" />
                    <span>{portfolio.design_concept}</span>
                  </div>
                )}

                {portfolio.caption && (
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#424245] dark:text-zinc-300 sm:text-base">
                    {portfolio.caption}
                  </p>
                )}

                {/* Metadata Grid */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F5F5F7] p-3.5 dark:bg-white/[0.05]">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#86868B] dark:text-zinc-400">
                      <Layers className="h-3.5 w-3.5" />
                      <span>{isStory ? "Jumlah Story" : "Jumlah Slide"}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#1D1D1F] dark:text-white sm:text-base">
                      {isStory
                        ? `${portfolio.slide_count} Frame Instastory`
                        : `${portfolio.slide_count} Slide`}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F5F5F7] p-3.5 dark:bg-white/[0.05]">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#86868B] dark:text-zinc-400">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Tanggal Posting</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#1D1D1F] dark:text-white sm:text-base">
                      {formatDateId(portfolio.posted_at)}
                    </p>
                  </div>
                </div>

                {/* Instagram-Style Comments Section */}
                <div
                  id="komentar"
                  className="mt-6 scroll-mt-24 rounded-3xl border border-black/[0.06] bg-[#FBFBFD] p-4 dark:border-white/[0.08] dark:bg-white/[0.03] sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-[#1D1D1F] dark:text-white">
                      <MessageCircle className="h-4 w-4" />
                      Komentar ({comments.length})
                    </h2>
                    <span className="text-[11px] text-[#86868B] dark:text-zinc-400">
                      Tulis apresiasi atau pertanyaanmu
                    </span>
                  </div>

                  {/* Comment List */}
                  <div className="mt-3.5 max-h-60 space-y-3 overflow-y-auto pr-1">
                    {comments.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-black/10 py-5 text-center text-xs text-[#86868B] dark:border-white/10 dark:text-zinc-400">
                        Belum ada komentar. Yuk jadi yang pertama berkomentar!
                      </p>
                    ) : (
                      comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="flex items-start gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/[0.04] dark:bg-[#222224] dark:ring-white/[0.06]"
                        >
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: "var(--accent-color)" }}
                          >
                            {cmt.author_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-bold text-[#1D1D1F] dark:text-white">
                                {cmt.author_name}
                              </p>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="text-[10px] text-[#86868B] dark:text-zinc-400">
                                  {formatCommentDate(cmt.created_at)}
                                </span>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(cmt.id)}
                                    title="Hapus komentar (Admin)"
                                    className="text-rose-500 transition-opacity hover:opacity-75"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-[#424245] dark:text-zinc-300">
                              {cmt.content}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Comment Form */}
                  <form
                    onSubmit={handleSubmitComment}
                    className="mt-4 space-y-2 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]"
                  >
                    <input
                      ref={commentInputRef}
                      type="text"
                      maxLength={60}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Nama atau @username IG kamu..."
                      className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs text-[#1D1D1F] outline-none transition-colors focus:border-black/30 dark:border-white/10 dark:bg-[#222224] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-white/30"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={500}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Tambahkan komentar..."
                        className="flex-1 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-xs text-[#1D1D1F] outline-none transition-colors focus:border-black/30 dark:border-white/10 dark:bg-[#222224] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-white/30"
                      />
                      <button
                        type="submit"
                        disabled={commentSubmitting}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                        style={{ backgroundColor: "var(--accent-color)" }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {commentSubmitting ? "..." : "Kirim"}
                      </button>
                    </div>
                    {commentError && (
                      <p className="text-[11px] font-medium text-rose-500">
                        {commentError}
                      </p>
                    )}
                  </form>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-3 border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-4 text-base font-bold text-white transition-all hover:scale-[1.01] active:scale-[0.98]"
                >
                  <Sparkles className="h-5 w-5" />
                  Bikin Kayak Gini (Tanpa DP)
                </a>

                {portfolio.instagram_url && (
                  <a
                    href={portfolio.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-black/10 bg-white py-3 text-sm font-semibold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#222224] dark:text-white dark:hover:bg-white/10"
                  >
                    <Instagram className="h-4 w-4 text-pink-500" />
                    Lihat di Instagram
                  </a>
                )}

                <p className="pt-1 text-center text-xs text-[#86868B] dark:text-zinc-400">
                  Pesan otomatis ke WhatsApp: “{waMessage}”
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
