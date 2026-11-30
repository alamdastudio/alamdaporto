"use client";

import React, { useMemo, useState } from "react";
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
} from "lucide-react";
import {
  ClientOrder,
  getCategoryEmoji,
  MemberLeaderboardData,
  MemberPublic,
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
  initialLeaderboard: MemberLeaderboardData;
  initialMember: MemberPublic | null;
  initialMemberOrders: ClientOrder[];
  isAdmin?: boolean;
  settings: SiteSettings;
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

function ShowcaseCard({
  post,
  rank,
  tierEmoji,
  tierName,
  canDelete,
  onDelete,
}: {
  post: MemberShowcasePost;
  rank?: number;
  tierEmoji?: string;
  tierName?: string;
  canDelete: boolean;
  onDelete: (post: MemberShowcasePost) => void;
}) {
  const slides =
    post.slides && post.slides.length > 0 ? post.slides : [post.cover_image];
  const [idx, setIdx] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const isStory = post.media_type === "instastory";
  const rankBadge = getRankBadge(rank);

  const handleToggleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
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

  return (
    <article className="liquid-glass-card flex flex-col overflow-hidden rounded-[28px] transition-all duration-300 hover:-translate-y-0.5">
      {/* Member Header */}
      <div className="flex items-center justify-between gap-2.5 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {post.member_avatar ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={post.member_avatar}
              alt={post.member_name}
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-sky-300/20"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-black text-white">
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
            <p className="truncate text-[11px] text-[#6E6E73] dark:text-slate-400">
              {post.member_handle || post.member_code}
              {tierName ? ` · ${tierEmoji} ${tierName}` : ""}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-sky-500/15 px-2.5 py-1 text-[10px] font-bold text-sky-700 dark:bg-sky-400/20 dark:text-sky-200">
          {getCategoryEmoji(post.category)} {post.category}
        </span>
      </div>

      {/* Interactive Slide Carousel */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0E1526]">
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
            "relative z-10 h-full w-full",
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

      {/* Footer Actions & Caption */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleToggleLike}
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-bold transition-transform active:scale-90",
                  liked
                    ? "text-rose-500"
                    : "text-[#424245] hover:text-rose-500 dark:text-slate-300 dark:hover:text-rose-400"
                )}
              >
                <Heart
                  className={cn(
                    "h-4 w-4",
                    liked && "fill-rose-500 text-rose-500"
                  )}
                />
                <span className="tabular-nums">{likesCount} Suka</span>
              </button>

              <span className="font-mono text-[10px] font-semibold text-[#86868B] dark:text-slate-400">
                Order {post.order_code}
              </span>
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
            </div>
          </div>

          <h3 className="mt-2.5 text-base font-extrabold leading-snug text-[#1D1D1F] dark:text-white">
            {post.title}
          </h3>
          {post.caption && (
            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#424245] dark:text-slate-300">
              {post.caption}
            </p>
          )}
        </div>

        <p className="mt-3 border-t border-black/[0.06] pt-2.5 text-[10px] text-[#86868B] dark:border-white/10 dark:text-slate-400">
          Dibagikan di Member Area · {formatDateIdShort(post.created_at)}
        </p>
      </div>
    </article>
  );
}

export function MemberAreaClient({
  initialShowcases,
  initialLeaderboard,
  initialMember,
  initialMemberOrders,
  isAdmin = false,
  settings,
}: MemberAreaClientProps) {
  const router = useRouter();
  const [showcases, setShowcases] =
    useState<MemberShowcasePost[]>(initialShowcases);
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
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1D1D1F] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl dark:border dark:border-sky-300/20 dark:bg-[#131D33]">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 pt-28 sm:px-6 sm:pt-32 lg:px-8">
        {/* 1. HERO MEMBER AREA */}
        <section className="liquid-glass-highlight relative overflow-hidden rounded-[36px] p-6 text-white sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-60 w-60 rounded-full bg-sky-400/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-10 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                <span>ALAMDA CREACTIVE STUDIO · Member Area</span>
              </div>
              <h1 className="mt-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                Ruang Karya &amp; Komunitas Member ✨
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Halaman khusus bagi Member yang sudah order di{" "}
                <strong className="text-white">ALAMDA CREACTIVE STUDIO</strong>{" "}
                untuk mengupload hasil desain orderannya, saling menginspirasi,
                naik peringkat, dan langsung dapat bonus{" "}
                <strong className="text-sky-300">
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
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1D1D1F] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                      >
                        <Upload className="h-4 w-4 text-sky-600" />
                        Upload Desain Orderanmu (+
                        {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOrderModalOpen(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1D1D1F] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                      >
                        <Plus className="h-4 w-4 text-sky-600" />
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
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs font-extrabold text-[#1D1D1F] shadow-lg transition-transform hover:scale-[1.02] active:scale-95 sm:text-sm"
                    >
                      <User className="h-4 w-4 text-sky-600" />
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
                <Users className="h-5 w-5 text-sky-300" />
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
                    className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white/70 p-3.5 dark:border-white/10 dark:bg-[#0E1629]/75"
                  >
                    <span className="text-2xl">
                      {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : "🥉"}
                    </span>
                    {entry.avatar_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={entry.avatar_url}
                        alt={entry.full_name}
                        className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-sky-300/20"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-black text-white">
                        {entry.full_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                        {entry.full_name}
                      </p>
                      <p className="truncate text-[11px] text-[#6E6E73] dark:text-slate-400">
                        {entry.instagram_username || entry.member_code} ·{" "}
                        {t.emoji} {t.name}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-black text-sky-600 dark:text-sky-300">
                        {entry.total_orders}x
                      </p>
                      <p className="text-[10px] font-semibold text-[#86868B] dark:text-slate-400">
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
                    : "liquid-glass-pill text-[#424245] dark:text-slate-200"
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
                      : "liquid-glass-pill text-[#424245] dark:text-slate-200"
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
                    ? "bg-sky-600 text-white dark:bg-sky-400 dark:text-[#081020]"
                    : "liquid-glass-pill text-[#1D1D1F] dark:text-slate-200"
                )}
              >
                {onlyMine ? "✓ Hanya Karya Saya" : "Filter: Karya Saya"}
              </button>
            )}
          </div>

          {filteredShowcases.length === 0 ? (
            <div className="liquid-glass-card rounded-[32px] px-6 py-16 text-center">
              <Layers className="mx-auto h-10 w-10 text-sky-500/70" />
              <h3 className="mt-3 text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Belum Ada Karya di Kategori Ini
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#6E6E73] dark:text-slate-400">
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
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredShowcases.map((post) => {
                const rankInfo = rankByMemberId.get(post.member_id);
                const canDelete = Boolean(
                  isAdmin || (member && post.member_id === member.id)
                );
                return (
                  <ShowcaseCard
                    key={post.id}
                    post={post}
                    rank={rankInfo?.rank}
                    tierEmoji={rankInfo?.tierEmoji}
                    tierName={rankInfo?.tierName}
                    canDelete={canDelete}
                    onDelete={handleDeletePost}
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
