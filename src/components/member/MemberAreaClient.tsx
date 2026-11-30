"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Upload,
  Heart,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Sparkles,
  Instagram,
  Trash2,
  Check,
  Users,
  Layers,
  MessageCircle,
  User,
  Award,
  Plus,
  Send,
  Bookmark,
  Loader2,
  X,
} from "lucide-react";
import {
  ClientOrder,
  getCategoryEmoji,
  MemberLeaderboardData,
  MemberPublic,
  MemberShowcaseComment,
  MemberShowcasePost,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
  SiteSettings,
} from "@/types/database";
import { getMemberTier, PORTFOLIO_UPLOAD_BONUS_POINTS } from "@/lib/loyalty";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { MemberAreaUploadModal } from "@/components/member/MemberAreaUploadModal";
import { OrderFormModal } from "@/components/order/OrderFormModal";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface MemberAreaClientProps {
  initialShowcases: MemberShowcasePost[];
  initialComments: MemberShowcaseComment[];
  initialLeaderboard: MemberLeaderboardData;
  initialMember: MemberPublic | null;
  initialMemberOrders: ClientOrder[];
  isAdmin?: boolean;
  settings: SiteSettings;
}

const LIKED_SHOWCASES_KEY = "alamda_liked_member_showcases";
const SAVED_SHOWCASES_KEY = "alamda_saved_member_showcases";

function readIdSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, set: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch {
    // ignore
  }
}

function getRankBadge(rank?: number): string | null {
  if (!rank) return null;
  if (rank === 1) return "🥇 #1";
  if (rank === 2) return "🥈 #2";
  if (rank === 3) return "🥉 #3";
  return `#${rank}`;
}

function formatDateIdShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "baru saja";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}h`;
  return formatDateIdShort(iso);
}

function ShowcaseCard({
  post,
  comments,
  currentMember,
  isAdmin,
  rank,
  tierEmoji,
  tierName,
  canDelete,
  onDelete,
  onCommentAdded,
  onCommentDeleted,
}: {
  post: MemberShowcasePost;
  comments: MemberShowcaseComment[];
  currentMember: MemberPublic | null;
  isAdmin: boolean;
  rank?: number;
  tierEmoji?: string;
  tierName?: string;
  canDelete: boolean;
  onDelete: (post: MemberShowcasePost) => void;
  onCommentAdded: (comment: MemberShowcaseComment) => void;
  onCommentDeleted: (showcaseId: string, commentId: string) => void;
}) {
  const slides =
    post.slides && post.slides.length > 0 ? post.slides : [post.cover_image];
  const [idx, setIdx] = useState(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [shareCopied, setShareCopied] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState("");
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  const isStory = post.media_type === "instastory";
  const rankBadge = getRankBadge(rank);

  useEffect(() => {
    setLiked(readIdSet(LIKED_SHOWCASES_KEY).has(post.id));
    setSaved(readIdSet(SAVED_SHOWCASES_KEY).has(post.id));
  }, [post.id]);

  const handleToggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    const set = readIdSet(LIKED_SHOWCASES_KEY);
    if (nextLiked) set.add(post.id);
    else set.delete(post.id);
    writeIdSet(LIKED_SHOWCASES_KEY, set);

    try {
      const res = await fetch(`/api/member-area/${post.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: nextLiked ? "like" : "unlike" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { likes_count?: number };
        if (typeof data.likes_count === "number") {
          setLikesCount(data.likes_count);
        }
      }
    } catch {
      // keep optimistic
    }
  };

  const handleToggleSave = () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    const set = readIdSet(SAVED_SHOWCASES_KEY);
    if (nextSaved) set.add(post.id);
    else set.delete(post.id);
    writeIdSet(SAVED_SHOWCASES_KEY, set);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/member-area#post-${post.id}`;
    const shareText = `Lihat karya "${post.title}" oleh ${post.member_name} di Member Area ALAMDA CREACTIVE STUDIO ✨`;

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `${post.title} — Member Area ALAMDA CREACTIVE STUDIO`,
          text: shareText,
          url: shareUrl,
        });
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2000);
        return;
      }
    } catch {
      // User cancelled or Web Share unavailable, fallback to clipboard
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleOpenComments = () => {
    setCommentsOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => commentInputRef.current?.focus(), 80);
      }
      return next;
    });
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    if (!currentMember && !guestName.trim()) {
      setCommentError("Isi nama kamu dulu untuk berkomentar.");
      return;
    }

    setCommentError("");
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/member-area/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: currentMember ? currentMember.full_name : guestName.trim(),
          content: trimmed,
        }),
      });
      const data = (await res.json()) as MemberShowcaseComment & {
        error?: string;
      };
      if (!res.ok) {
        setCommentError(data.error || "Gagal mengirim komentar.");
        return;
      }
      onCommentAdded(data);
      setCommentText("");
      setCommentsOpen(true);
    } catch {
      setCommentError("Terjadi kendala koneksi.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const res = await fetch(
      `/api/member-area/${post.id}/comments?commentId=${encodeURIComponent(
        commentId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      onCommentDeleted(post.id, commentId);
    }
  };

  const visiblePreviewComments = commentsOpen ? comments : comments.slice(-2);

  return (
    <article
      id={`post-${post.id}`}
      className="liquid-glass-card flex scroll-mt-24 flex-col overflow-hidden rounded-[28px] transition-all duration-300 hover:-translate-y-0.5"
    >
      {/* Instagram-Style Member Header */}
      <div className="flex items-center justify-between gap-2.5 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {post.member_avatar ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={post.member_avatar}
              alt={post.member_name}
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-white/20"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-xs font-black text-white">
              {post.member_name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1">
              <p className="truncate text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                {post.member_name}
              </p>
              {rankBadge && (
                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                  {rankBadge}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
              {post.member_handle || post.member_code}
              {tierName ? ` · ${tierEmoji} ${tierName}` : ""}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] font-bold text-[#424245] dark:bg-white/10 dark:text-zinc-200">
          {getCategoryEmoji(post.category)} {post.category}
        </span>
      </div>

      {/* Interactive Slide Carousel (Double-tap to Like ala Instagram!) */}
      <div
        onDoubleClick={() => {
          if (!liked) handleToggleLike();
        }}
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#141414]"
      >
        {isStory && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={slides[idx]}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-2xl"
          />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={slides[idx]}
          alt={`${post.title} — Slide ${idx + 1}`}
          className={cn(
            "relative z-10 h-full w-full select-none",
            isStory ? "object-contain p-2" : "object-cover"
          )}
        />

        {/* Slide count pill */}
        <span className="absolute right-3 top-3 z-20 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
          {idx + 1} / {slides.length}
        </span>

        {/* Arrows when multiple slides */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIdx((prev) => (prev - 1 + slides.length) % slides.length)
              }
              aria-label="Slide sebelumnya"
              className="absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-transform hover:scale-110 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev + 1) % slides.length)}
              aria-label="Slide berikutnya"
              className="absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-transform hover:scale-110 active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center gap-1.5">
              {slides.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  onClick={() => setIdx(dotIdx)}
                  aria-label={`Ke slide ${dotIdx + 1}`}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    dotIdx === idx
                      ? "w-5 bg-white"
                      : "w-1.5 bg-white/45 hover:bg-white/75"
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Authentic Instagram Action Bar (Like, Comment, Share, Save) */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleToggleLike}
                aria-label={liked ? "Batal suka" : "Suka"}
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-bold transition-transform active:scale-90",
                  liked
                    ? "text-rose-500"
                    : "text-[#1D1D1F] hover:text-rose-500 dark:text-zinc-200 dark:hover:text-rose-400"
                )}
              >
                <Heart
                  className={cn(
                    "h-5 w-5",
                    liked && "fill-rose-500 text-rose-500"
                  )}
                />
                <span className="tabular-nums">{likesCount}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenComments}
                aria-label="Komentar"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:opacity-75 dark:text-zinc-200"
              >
                <MessageCircle className="h-5 w-5" />
                <span className="tabular-nums">{comments.length}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Bagikan postingan"
                title="Bagikan link postingan"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D1D1F] transition-colors hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      Disalin!
                    </span>
                  </>
                ) : (
                  <Send className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {post.instagram_url && (
                <a
                  href={post.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Buka Instagram Member"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-pink-500/15 text-pink-600 transition-colors hover:bg-pink-500/25 dark:text-pink-300"
                >
                  <Instagram className="h-3.5 w-3.5" />
                </a>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(post)}
                  title="Hapus karya dari Member Area"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 transition-colors hover:bg-rose-500/25 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleSave}
                aria-label={saved ? "Hapus dari simpanan" : "Simpan"}
                className={cn(
                  "p-1 transition-transform active:scale-90",
                  saved
                    ? "text-[#1D1D1F] dark:text-white"
                    : "text-[#86868B] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                <Bookmark
                  className={cn("h-5 w-5", saved && "fill-current")}
                />
              </button>
            </div>
          </div>

          {/* Title & Caption */}
          <h3 className="mt-3 text-sm font-extrabold leading-snug text-[#1D1D1F] dark:text-white">
            {post.title}
          </h3>
          {post.caption && (
            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#424245] dark:text-zinc-300">
              <strong className="mr-1.5 text-[#1D1D1F] dark:text-white">
                {post.member_handle || post.member_name}
              </strong>
              {post.caption}
            </p>
          )}

          {/* Instagram-style Comments Preview & Thread */}
          <div className="mt-3 space-y-2 border-t border-black/[0.06] pt-2.5 dark:border-white/10">
            {comments.length > 2 && !commentsOpen && (
              <button
                type="button"
                onClick={() => setCommentsOpen(true)}
                className="text-[11px] font-semibold text-[#86868B] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              >
                Lihat semua {comments.length} komentar
              </button>
            )}

            {visiblePreviewComments.length > 0 && (
              <div
                className={cn(
                  "space-y-1.5",
                  commentsOpen && "max-h-44 overflow-y-auto pr-1"
                )}
              >
                {visiblePreviewComments.map((c) => {
                  const canDeleteComment = Boolean(
                    isAdmin ||
                      (currentMember && c.member_id === currentMember.id)
                  );
                  return (
                    <div
                      key={c.id}
                      className="group flex items-start justify-between gap-2 text-xs leading-snug"
                    >
                      <p className="min-w-0 flex-1 text-[#424245] dark:text-zinc-300">
                        <strong className="mr-1.5 font-bold text-[#1D1D1F] dark:text-white">
                          {c.author_handle || c.author_name}
                        </strong>
                        <span>{c.content}</span>
                        <span className="ml-1.5 text-[10px] text-[#86868B] dark:text-zinc-500">
                          {formatRelativeTime(c.created_at)}
                        </span>
                      </p>
                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          title="Hapus komentar"
                          className="shrink-0 text-[#86868B] opacity-70 transition-opacity hover:text-rose-500 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Comment Composer */}
            {commentsOpen ? (
              <form onSubmit={handleSubmitComment} className="space-y-2 pt-1">
                {!currentMember && (
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Nama kamu..."
                    className="w-full rounded-xl border border-black/10 bg-white/90 px-3 py-1.5 text-xs text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/15 dark:bg-[#1C1C1C] dark:text-white dark:placeholder:text-zinc-500"
                  />
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    ref={commentInputRef}
                    type="text"
                    required
                    maxLength={500}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      currentMember
                        ? `Komentari sebagai ${currentMember.full_name.split(" ")[0]}...`
                        : "Tulis komentar..."
                    }
                    className="min-w-0 flex-1 rounded-full border border-black/10 bg-white/90 px-3.5 py-1.5 text-xs text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/15 dark:bg-[#1C1C1C] dark:text-white dark:placeholder:text-zinc-500"
                  />
                  <button
                    type="submit"
                    disabled={submittingComment || !commentText.trim()}
                    className="inline-flex h-8 shrink-0 items-center justify-center rounded-full px-3 text-xs font-bold text-white transition-all disabled:opacity-45"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  >
                    {submittingComment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Kirim"
                    )}
                  </button>
                </div>
                {commentError && (
                  <p className="text-[11px] font-semibold text-rose-500">
                    {commentError}
                  </p>
                )}
              </form>
            ) : (
              <button
                type="button"
                onClick={handleOpenComments}
                className="w-full text-left text-[11px] text-[#86868B] transition-colors hover:text-[#1D1D1F] dark:text-zinc-500 dark:hover:text-zinc-300"
              >
                Tambahkan komentar...
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2.5 text-[10px] text-[#86868B] dark:border-white/10 dark:text-zinc-500">
          <span>{formatDateIdShort(post.created_at)}</span>
          <span className="font-mono">Order {post.order_code}</span>
        </div>
      </div>
    </article>
  );
}

export function MemberAreaClient({
  initialShowcases,
  initialComments,
  initialLeaderboard,
  initialMember,
  initialMemberOrders,
  isAdmin = false,
  settings,
}: MemberAreaClientProps) {
  const router = useRouter();
  const [showcases, setShowcases] =
    useState<MemberShowcasePost[]>(initialShowcases);
  const [allComments, setAllComments] =
    useState<MemberShowcaseComment[]>(initialComments);
  const [member, setMember] = useState<MemberPublic | null>(initialMember);
  const [selectedCategory, setSelectedCategory] = useState<
    "Semua" | PortfolioCategory
  >("Semua");
  const [onlyMine, setOnlyMine] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [toast, setToast] = useState("");

  const eligibleOrders = initialMemberOrders.filter(
    (o) => o.status !== "dibatalkan"
  );
  const myUploadedOrderCodes = showcases
    .filter((s) => member && s.member_id === member.id)
    .map((s) => s.order_code);

  const rankByMemberId = useMemo(() => {
    const map = new Map<
      string,
      { rank: number; tierEmoji: string; tierName: string }
    >();
    for (const entry of initialLeaderboard.leaderboard) {
      const t = getMemberTier(entry.lifetime_points);
      map.set(entry.member_id, {
        rank: entry.rank,
        tierEmoji: t.emoji,
        tierName: t.name,
      });
    }
    return map;
  }, [initialLeaderboard]);

  const commentsByPostId = useMemo(() => {
    const map = new Map<string, MemberShowcaseComment[]>();
    for (const c of allComments) {
      const list = map.get(c.showcase_id) || [];
      list.push(c);
      map.set(c.showcase_id, list);
    }
    return map;
  }, [allComments]);

  const filteredShowcases = useMemo(() => {
    return showcases.filter((post) => {
      if (onlyMine && member && post.member_id !== member.id) return false;
      if (selectedCategory !== "Semua" && post.category !== selectedCategory)
        return false;
      return true;
    });
  }, [showcases, selectedCategory, onlyMine, member]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3800);
  };

  const handleDeletePost = async (post: MemberShowcasePost) => {
    const confirmed = window.confirm(
      `Hapus karya "${post.title}" dari Member Area?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/member-area/${post.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      showToast("Gagal menghapus karya.");
      return;
    }
    setShowcases((prev) => prev.filter((s) => s.id !== post.id));
    showToast(`Karya "${post.title}" dihapus dari Member Area.`);
    router.refresh();
  };

  const mindaoooWaUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Halo Mindaooo (ALAMDA CREACTIVE STUDIO)! Saya mau tanya-tanya soal Member Area & jasa desain ✨`
  );

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar
        member={member}
        isAdmin={isAdmin}
        onOpenOrder={() => setOrderModalOpen(true)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1C1C1C] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#242426]">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 pt-28 sm:px-6 sm:pt-32 lg:px-8">
        {/* 1. HERO MEMBER AREA */}
        <section className="liquid-glass-highlight relative overflow-hidden rounded-[36px] p-6 text-white sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, var(--neon-color) 0%, transparent 70%)",
            }}
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold backdrop-blur-md">
                <Sparkles
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--neon-color)" }}
                />
                <span>ALAMDA CREACTIVE STUDIO · Member Area</span>
              </div>
              <h1 className="mt-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                Ruang Karya &amp; Komunitas Member ✨
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Halaman khusus bagi Member yang sudah order di{" "}
                <strong className="text-white">ALAMDA CREACTIVE STUDIO</strong>{" "}
                untuk memamerkan hasil desainnya, saling like &amp; komentar,
                naik peringkat, dan klaim bonus{" "}
                <strong className="text-white">
                  +{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin
                </strong>
                !
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {member ? (
                  <>
                    {eligibleOrders.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setUploadModalOpen(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1C1C1C] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                      >
                        <Upload className="h-4 w-4" />
                        Upload Desain Orderanmu (+
                        {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOrderModalOpen(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1C1C1C] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                      >
                        <Plus className="h-4 w-4" />
                        Order Pertama untuk Upload Karya
                      </button>
                    )}
                    <Link
                      href="/member"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-3 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:text-sm"
                    >
                      <Award className="h-4 w-4 text-amber-300" />
                      Dashboard &amp; Poin Saya ({member.points_balance} Poin)
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login?tab=register"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1C1C1C] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                    >
                      <User className="h-4 w-4" />
                      Daftar / Masuk Member (+20 Poin)
                    </Link>
                    <button
                      type="button"
                      onClick={() => setOrderModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-5 py-3 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:text-sm"
                    >
                      Order Sekarang
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Community Stats */}
            <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-72">
              <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15">
                <Users className="h-5 w-5 text-white/80" />
                <p className="mt-2 text-2xl font-black">
                  {initialLeaderboard.totalMembers}
                </p>
                <p className="text-[11px] text-white/75">Member Aktif</p>
              </div>
              <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/15">
                <Layers className="h-5 w-5 text-emerald-300" />
                <p className="mt-2 text-2xl font-black">{showcases.length}</p>
                <p className="text-[11px] text-white/75">Karya Member</p>
              </div>
              <a
                href={mindaoooWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 flex items-center justify-between rounded-2xl bg-emerald-500/20 px-4 py-3 text-xs font-bold text-emerald-100 ring-1 ring-emerald-400/30 transition-colors hover:bg-emerald-500/30"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-300" />
                  Butuh bantuan? Chat Mindaooo
                </span>
                <span>→</span>
              </a>
            </div>
          </div>
        </section>

        {/* 2. TOP 3 PODIUM MEMBER TERSERING */}
        {initialLeaderboard.leaderboard.length > 0 && (
          <section className="liquid-glass-card rounded-[32px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-white sm:text-lg">
                  Top Member Tersering · ALAMDA CREACTIVE STUDIO
                </h2>
              </div>
              <Link
                href={member ? "/member" : "/login"}
                className="text-xs font-bold hover:underline"
                style={{ color: "var(--accent-color)" }}
              >
                Lihat Peringkat Lengkap &amp; Poin →
              </Link>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {initialLeaderboard.leaderboard.slice(0, 3).map((entry) => {
                const t = getMemberTier(entry.lifetime_points);
                return (
                  <div
                    key={entry.member_id}
                    className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white/70 p-3.5 dark:border-white/10 dark:bg-[#222224]/90"
                  >
                    <span className="text-2xl">
                      {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : "🥉"}
                    </span>
                    {entry.avatar_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={entry.avatar_url}
                        alt={entry.full_name}
                        className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-white/20"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-xs font-black text-white">
                        {entry.full_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                        {entry.full_name}
                      </p>
                      <p className="truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
                        {entry.instagram_username || entry.member_code} ·{" "}
                        {t.emoji} {t.name}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className="text-sm font-black"
                        style={{ color: "var(--accent-color)" }}
                      >
                        {entry.total_orders}x
                      </p>
                      <p className="text-[10px] font-semibold text-[#86868B] dark:text-zinc-400">
                        Order
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. FILTER & FEED GALERI KARYA MEMBER */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("Semua")}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all",
                  selectedCategory === "Semua"
                    ? "liquid-glass-btn-primary text-white"
                    : "liquid-glass-pill text-[#424245] dark:text-zinc-200"
                )}
              >
                Semua ({showcases.length})
              </button>
              {PORTFOLIO_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setSelectedCategory(cat.value)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-all",
                    selectedCategory === cat.value
                      ? "liquid-glass-btn-primary text-white"
                      : "liquid-glass-pill text-[#424245] dark:text-zinc-200"
                  )}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>

            {member && (
              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all",
                  onlyMine
                    ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                    : "liquid-glass-pill text-[#1D1D1F] dark:text-zinc-200"
                )}
              >
                {onlyMine ? "✓ Hanya Karya Saya" : "Filter: Karya Saya"}
              </button>
            )}
          </div>

          {filteredShowcases.length === 0 ? (
            <div className="liquid-glass-card rounded-[32px] px-6 py-16 text-center">
              <Layers className="mx-auto h-10 w-10 text-[#86868B]" />
              <h3 className="mt-3 text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Belum Ada Karya di Kategori Ini
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#6E6E73] dark:text-zinc-400">
                Jadilah yang pertama membagikan hasil desain orderanmu di Member
                Area dan klaim +{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin!
              </p>
              {member && eligibleOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(true)}
                  className="liquid-glass-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Hasil Desain (+{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                </button>
              )}
            </div>
          ) : (
            <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredShowcases.map((post) => {
                const rankInfo = rankByMemberId.get(post.member_id);
                const canDelete = Boolean(
                  isAdmin || (member && post.member_id === member.id)
                );
                return (
                  <ShowcaseCard
                    key={post.id}
                    post={post}
                    comments={commentsByPostId.get(post.id) || []}
                    currentMember={member}
                    isAdmin={isAdmin}
                    rank={rankInfo?.rank}
                    tierEmoji={rankInfo?.tierEmoji}
                    tierName={rankInfo?.tierName}
                    canDelete={canDelete}
                    onDelete={handleDeletePost}
                    onCommentAdded={(newC) =>
                      setAllComments((prev) => [...prev, newC])
                    }
                    onCommentDeleted={(_sid, cid) =>
                      setAllComments((prev) => prev.filter((c) => c.id !== cid))
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />

      {/* Member Area Upload Modal */}
      {member && (
        <MemberAreaUploadModal
          isOpen={uploadModalOpen}
          orders={initialMemberOrders}
          uploadedOrderCodes={myUploadedOrderCodes}
          memberHandle={member.instagram_username}
          onClose={() => setUploadModalOpen(false)}
          onSaved={({ post, member: updatedMem, pointsAwarded }) => {
            setShowcases((prev) => [post, ...prev]);
            if (updatedMem) setMember(updatedMem);
            setUploadModalOpen(false);
            showToast(
              pointsAwarded && pointsAwarded > 0
                ? `Karya kamu tayang di Member Area & dapat +${pointsAwarded} Poin! 🎉`
                : `Karya "${post.title}" berhasil dibagikan di Member Area! ✨`
            );
            router.refresh();
          }}
        />
      )}

      {/* Order Form Modal */}
      <OrderFormModal
        isOpen={orderModalOpen}
        selectedPreset={{ serviceType: "feed", quantity: 10 }}
        member={member}
        onClose={() => setOrderModalOpen(false)}
      />
    </div>
  );
}
