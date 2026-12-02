"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Gift,
  Sparkles,
  LogOut,
  Ticket,
  ShoppingBag,
  History,
  Check,
  Copy,
  Award,
  Plus,
  Loader2,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Camera,
  Pencil,
  Trophy,
  Crown,
  X,
  Trash2,
  Instagram,
  Music2,
  Phone,
  Users,
  TrendingUp,
  Upload,
  ExternalLink,
  Layers,
  MessageCircle,
} from "lucide-react";
import {
  ClientOrder,
  getCategoryEmoji,
  MemberLeaderboardData,
  MemberPublic,
  MemberShowcasePost,
  MemberVoucher,
  ORDER_STATUS_OPTIONS,
  PointTransaction,
  REWARD_CATALOG,
} from "@/types/database";
import {
  getMemberTier,
  MEMBER_TIERS,
  PORTFOLIO_UPLOAD_BONUS_POINTS,
} from "@/lib/loyalty";
import { ThemeModeToggle } from "@/components/providers/SiteThemeProvider";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { OrderFormModal } from "@/components/order/OrderFormModal";
import { MemberAreaUploadModal } from "@/components/member/MemberAreaUploadModal";
import { buildWhatsAppUrl, cn, formatRupiah } from "@/lib/utils";

interface MemberDashboardClientProps {
  initialMember: MemberPublic;
  initialOrders: ClientOrder[];
  initialTransactions: PointTransaction[];
  initialLeaderboard: MemberLeaderboardData;
  initialMemberShowcases: MemberShowcasePost[];
  whatsappNumber?: string;
}

function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRankMedal(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

/**
 * Center-crops and resizes selected image to a crisp 512x512 WebP avatar on the client
 * so profile photo uploads are fast, lightweight, and perfectly framed.
 */
async function prepareSquareAvatarFile(file: File): Promise<File> {
  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal memuat gambar."));
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.88)
    );
    if (!blob) return file;
    return new File([blob], "avatar.webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

function MemberAvatar({
  src,
  name,
  sizeClass = "h-12 w-12 text-sm",
}: {
  src?: string | null;
  name: string;
  sizeClass?: string;
}) {
  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={`Foto profil ${name}`}
        className={cn(
          "shrink-0 rounded-full object-cover ring-2 ring-white/40 dark:ring-sky-300/25",
          sizeClass
        )}
      />
    );
  }
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 font-black text-white shadow-inner ring-2 ring-white/35",
        sizeClass
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export function MemberDashboardClient({
  initialMember,
  initialOrders,
  initialTransactions,
  initialLeaderboard,
  initialMemberShowcases,
  whatsappNumber = "6285855179986",
}: MemberDashboardClientProps) {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [member, setMember] = useState<MemberPublic>(initialMember);
  const [orders, setOrders] = useState<ClientOrder[]>(initialOrders);
  const [transactions, setTransactions] =
    useState<PointTransaction[]>(initialTransactions);
  const [leaderboardData, setLeaderboardData] =
    useState<MemberLeaderboardData>(initialLeaderboard);
  const [memberShowcases, setMemberShowcases] = useState<MemberShowcasePost[]>(
    initialMemberShowcases
  );

  useEffect(() => {
    setMember(initialMember);
  }, [initialMember]);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setTransactions(initialTransactions);
  }, [initialTransactions]);

  useEffect(() => {
    setLeaderboardData(initialLeaderboard);
  }, [initialLeaderboard]);

  useEffect(() => {
    setMemberShowcases(initialMemberShowcases);
  }, [initialMemberShowcases]);

  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [preselectedVoucher, setPreselectedVoucher] = useState<string>("");

  // Member Area Upload Modal states
  const [showcaseModalOpen, setShowcaseModalOpen] = useState(false);
  const [showcaseOrderCode, setShowcaseOrderCode] = useState("");
  const [deletingShowcaseId, setDeletingShowcaseId] = useState<string | null>(
    null
  );

  const eligibleOrders = orders.filter((o) => o.status !== "dibatalkan");
  const uploadedOrderCodes = memberShowcases
    .map((s) => s.order_code)
    .filter((c): c is string => Boolean(c));

  const mindaoooWaUrl = buildWhatsAppUrl(
    whatsappNumber,
    `Halo Mindaooo (ALAMDA CREACTIVE STUDIO)! 👋 Saya ${member.full_name} (Member ${member.member_code}), ingin konsultasi / tanya seputar pesanan saya ✨`
  );

  // Profile editor & avatar upload states
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [editName, setEditName] = useState(member.full_name);
  const [editBio, setEditBio] = useState(member.bio || "");
  const [editIg, setEditIg] = useState(member.instagram_username || "");
  const [editTiktok, setEditTiktok] = useState(member.tiktok_username || "");
  const [editWa, setEditWa] = useState(member.whatsapp_number || "");
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(
    member.avatar_url || null
  );

  const tier = getMemberTier(member.lifetime_points || 0);
  const activeVouchers = (member.vouchers || []).filter(
    (v) => v.status === "active"
  );
  const usedVouchers = (member.vouchers || []).filter(
    (v) => v.status === "used"
  );

  const progressPct = tier.nextTierPoints
    ? Math.min(
        100,
        Math.round(
          (((member.lifetime_points || 0) - tier.minPoints) /
            (tier.nextTierPoints - tier.minPoints)) *
            100
        )
      )
    : 100;

  const myRank = leaderboardData.currentRank;
  const nextAbove = leaderboardData.nextAbove;
  const ordersNeededToClimb =
    myRank && nextAbove
      ? Math.max(1, nextAbove.total_orders - myRank.total_orders + 1)
      : 0;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const openProfileEditor = () => {
    setEditName(member.full_name);
    setEditBio(member.bio || "");
    setEditIg(member.instagram_username || "");
    setEditTiktok(member.tiktok_username || "");
    setEditWa(member.whatsapp_number || "");
    setEditAvatarUrl(member.avatar_url || null);
    setProfileError("");
    setProfileModalOpen(true);
  };

  const handleAvatarFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }

    setUploadingAvatar(true);
    setProfileError("");
    try {
      const processed = await prepareSquareAvatarFile(file);
      const fd = new FormData();
      fd.append("file", processed);

      const res = await fetch("/api/member/avatar", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        member?: MemberPublic;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.member) {
        const msg = data.error || "Gagal mengupload foto profil.";
        setProfileError(msg);
        showToast(msg);
        return;
      }

      setMember(data.member);
      setEditAvatarUrl(data.member.avatar_url || null);
      setLeaderboardData((prev) => ({
        ...prev,
        leaderboard: prev.leaderboard.map((row) =>
          row.member_id === data.member!.id
            ? { ...row, avatar_url: data.member!.avatar_url || null }
            : row
        ),
        currentRank:
          prev.currentRank && prev.currentRank.member_id === data.member!.id
            ? {
                ...prev.currentRank,
                avatar_url: data.member!.avatar_url || null,
              }
            : prev.currentRank,
      }));
      showToast("Foto profil berhasil diperbarui! 📸");
      router.refresh();
    } catch {
      showToast("Terjadi kesalahan saat mengupload foto profil.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/member/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: editName.trim(),
          bio: editBio.trim() || null,
          avatar_url: editAvatarUrl,
          instagram_username: editIg.trim(),
          tiktok_username: editTiktok.trim() || null,
          whatsapp_number: editWa.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        member?: MemberPublic;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.member) {
        setProfileError(data.error || "Gagal menyimpan profil.");
        return;
      }

      setMember(data.member);
      setLeaderboardData((prev) => ({
        ...prev,
        leaderboard: prev.leaderboard.map((row) =>
          row.member_id === data.member!.id
            ? {
                ...row,
                full_name: data.member!.full_name,
                instagram_username: data.member!.instagram_username,
                bio: data.member!.bio || null,
                avatar_url: data.member!.avatar_url || null,
              }
            : row
        ),
        currentRank:
          prev.currentRank && prev.currentRank.member_id === data.member!.id
            ? {
                ...prev.currentRank,
                full_name: data.member!.full_name,
                instagram_username: data.member!.instagram_username,
                bio: data.member!.bio || null,
                avatar_url: data.member!.avatar_url || null,
              }
            : prev.currentRank,
      }));
      setProfileModalOpen(false);
      showToast("Profil member berhasil diperbarui ✨");
      router.refresh();
    } catch {
      setProfileError("Terjadi kendala koneksi saat menyimpan profil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/member/auth", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  const handleRedeem = async (rewardId: string, title: string, cost: number) => {
    if (redeemingId) return;
    const confirmed = window.confirm(
      `Tukar ${cost} poin kamu untuk "${title}"?`
    );
    if (!confirmed) return;

    setRedeemingId(rewardId);
    try {
      const res = await fetch("/api/member/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reward_id: rewardId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        member?: MemberPublic;
        voucher?: MemberVoucher;
      };

      if (!res.ok || !data.ok || !data.member || !data.voucher) {
        showToast(data.error || "Gagal menukar poin.");
        return;
      }

      setMember(data.member);
      setTransactions((prev) => [
        {
          id: `local-${Date.now()}`,
          member_id: member.id,
          type: "redeem",
          points: -cost,
          description: `Tukar poin: ${title} (${data.voucher!.code})`,
          order_code: null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(`Berhasil! Kode voucher ${data.voucher.code} siap dipakai 🎉`);
      router.refresh();
    } finally {
      setRedeemingId(null);
    }
  };

  const handleCopyVoucher = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleUseVoucherForOrder = (voucherCode: string) => {
    setPreselectedVoucher(voucherCode);
    setOrderModalOpen(true);
  };

  const openNewShowcaseUpload = (orderCode = "") => {
    setShowcaseOrderCode(orderCode);
    setShowcaseModalOpen(true);
  };

  const handleDeleteMemberShowcase = async (post: MemberShowcasePost) => {
    if (deletingShowcaseId) return;
    const confirmed = window.confirm(
      `Hapus karya "${post.title}" dari Member Area?`
    );
    if (!confirmed) return;

    setDeletingShowcaseId(post.id);
    try {
      const res = await fetch(`/api/member-area/${post.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        showToast("Gagal menghapus karya dari Member Area.");
        return;
      }
      setMemberShowcases((prev) => prev.filter((p) => p.id !== post.id));
      showToast(`Karya "${post.title}" dihapus dari Member Area.`);
      router.refresh();
    } finally {
      setDeletingShowcaseId(null);
    }
  };

  return (
    <div className="min-h-screen bg-transparent pb-20">
      {/* Hidden Avatar Upload Input */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={handleAvatarFileChange}
      />

      {/* Sticky Apple Translucent Member Top Bar */}
      <header className="liquid-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="liquid-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1F] dark:text-white"
              title="Kembali ke Website"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-semibold leading-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-base">
                ALAMDA CREACTIVE STUDIO · Member
              </h1>
              <p className="text-[11px] text-[#6E6E73] dark:text-zinc-400">
                {member.instagram_username || member.email} · ID{" "}
                {member.member_code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeModeToggle compact />
            <Link
              href="/member-area"
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-zinc-100"
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Member Area</span>
            </Link>
            <a
              href={mindaoooWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/25 dark:text-emerald-300"
              title="Chat Mindaooo via WhatsApp"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Chat Mindaooo</span>
            </a>
            <button
              type="button"
              onClick={openProfileEditor}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-[#1D1D1F] transition-transform hover:scale-[1.02] dark:text-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit Profil</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreselectedVoucher("");
                setOrderModalOpen(true);
              }}
              className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Order Baru</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-500/25 dark:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1D1D1F] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#242426]">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-8 px-4 pt-7 sm:px-6 lg:px-8">
        {/* 1. PROFIL MEMBER & APPLE WALLET 3D DIGITAL CARD + CARA KUMPULKAN POIN */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Interactive 3D Metallic Apple Wallet Member Pass */}
          <SpatialCard3D
            intensity="card"
            className="liquid-glass-highlight relative overflow-hidden rounded-[28px] p-6 text-white sm:p-8 lg:col-span-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full opacity-25 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, var(--neon-color) 0%, transparent 70%)",
              }}
            />

            <div className="relative flex flex-wrap items-start justify-between gap-4">
              {/* Avatar + Name + Bio */}
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <div className="relative shrink-0">
                  <MemberAvatar
                    src={member.avatar_url}
                    name={member.full_name}
                    sizeClass="h-20 w-20 text-2xl sm:h-24 sm:w-24"
                  />
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    title="Ganti Foto Profil"
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1D1D1F] shadow-lg ring-2 ring-[#181818]/60 transition-transform hover:scale-110 active:scale-95 disabled:opacity-60"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-md">
                      <span>{tier.emoji}</span>
                      <span>{tier.name}</span>
                    </span>
                    {myRank && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/30">
                        <Trophy className="h-3 w-3" />
                        Peringkat #{myRank.rank}
                      </span>
                    )}
                    {member.auth_provider === "google" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-sky-100">
                        Google
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                    {member.full_name}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-white/75">
                    {member.instagram_username
                      ? `${member.instagram_username} · `
                      : ""}
                    {member.email}
                  </p>

                  {/* Bio Preview or Quick Add Prompt */}
                  {member.bio ? (
                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-white/90 sm:text-sm">
                      {member.bio}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={openProfileEditor}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-sky-200 transition-colors hover:bg-white/20"
                    >
                      <Pencil className="h-3 w-3" />
                      Tambahkan bio &amp; lengkapi profilmu...
                    </button>
                  )}
                </div>
              </div>

              {/* Active Points Badge */}
              <div className="shrink-0 rounded-2xl bg-white/10 px-4 py-2.5 text-right backdrop-blur-md ring-1 ring-white/15">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                  Saldo Poin Aktif
                </p>
                <p className="mt-0.5 text-3xl font-black tracking-tight text-white">
                  {member.points_balance}{" "}
                  <span
                    className="text-sm font-semibold"
                    style={{ color: "var(--neon-color)" }}
                  >
                    Poin
                  </span>
                </p>
              </div>
            </div>

            {/* Tier Progress */}
            <div className="relative mt-6 rounded-2xl bg-white/[0.08] p-4 ring-1 ring-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white/90">
                  Total Poin Terkumpul: {member.lifetime_points} Poin ·{" "}
                  {myRank?.total_orders ?? orders.length}x Order
                </span>
                <span
                  className="font-bold"
                  style={{ color: "var(--neon-color)" }}
                >
                  {tier.nextTierPoints
                    ? `${Math.max(0, tier.nextTierPoints - member.lifetime_points)} poin lagi ke ${tier.nextTierName}`
                    : "Level Tertinggi Tercapai 👑"}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: "var(--neon-color)",
                  }}
                />
              </div>
              <p className="mt-2 text-[11px] text-white/75">{tier.perkLabel}</p>
            </div>

            <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-white/65">
                  ID: {member.member_code}
                </span>
                <button
                  type="button"
                  onClick={openProfileEditor}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/25"
                >
                  <Pencil className="h-3 w-3" />
                  Ubah Nama / Bio / Foto
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreselectedVoucher("");
                  setOrderModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#1D1D1F] shadow-md transition-transform hover:scale-[1.02] active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                Order &amp; Kumpulkan Poin
              </button>
            </div>
          </SpatialCard3D>

          {/* Cara Kumpulkan Poin Card (Spatial 3D) */}
          <SpatialCard3D
            intensity="subtle"
            className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-6 sm:p-7 lg:col-span-5"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                Cara Kumpulkan Poin
              </p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                Makin Sering Order, Makin Cepat Tukar Desain Gratis.
              </h3>

              <ul className="mt-4 space-y-2.5 text-xs text-[#424245] dark:text-zinc-300">
                <li className="flex items-start gap-3 rounded-xl bg-[#F5F5F7] p-3.5 dark:bg-[#1C1C1C]">
                  <Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#1D1D1F] dark:text-zinc-200" />
                  <div>
                    <p className="font-semibold text-[#1D1D1F] dark:text-white">
                      Bonus Daftar Member: +20 Poin
                    </p>
                    <p className="text-[#6E6E73] dark:text-zinc-400">
                      Otomatis masuk saat daftar via Google atau Email.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-[#F5F5F7] p-3.5 dark:bg-[#1C1C1C]">
                  <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-[#1D1D1F] dark:text-zinc-200" />
                  <div>
                    <p className="font-semibold text-[#1D1D1F] dark:text-white">
                      Setiap Order Selesai: 1 Poin / Rp 10.000
                    </p>
                    <p className="text-[#6E6E73] dark:text-zinc-400">
                      Otomatis cair ke saldomu saat order berstatus{" "}
                      <strong className="font-semibold">Selesai &amp; Lunas</strong>.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-[#F5F5F7] p-3.5 dark:bg-[#1C1C1C]">
                  <Upload className="mt-0.5 h-4 w-4 shrink-0 text-[#1D1D1F] dark:text-zinc-200" />
                  <div>
                    <p className="font-semibold text-[#1D1D1F] dark:text-white">
                      Upload Hasil Desain di Member Area: +
                      {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin
                    </p>
                    <p className="text-[#6E6E73] dark:text-zinc-400">
                      Bagikan hasil desain orderanmu di halaman khusus Member
                      Area untuk langsung mendapat bonus poin.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-xl bg-[#F5F5F7] p-3.5 dark:bg-[#1C1C1C]">
                  <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#1D1D1F] dark:text-zinc-200" />
                  <div>
                    <p className="font-semibold text-[#1D1D1F] dark:text-white">
                      Naik Peringkat Member Tersering &amp; Level VIP
                    </p>
                    <p className="text-[#6E6E73] dark:text-zinc-400">
                      Summit Club +10% poin · Peak VIP +20% poin + masuk Hall of
                      Fame.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </SpatialCard3D>
        </section>

        {/* 2. SISTEM PERINGKAT MEMBER TERSERING (HALL OF FAME & LEADERBOARD) */}
        <section className="liquid-glass-card rounded-[28px] p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                Hall of Fame · Sistem Peringkat Member
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                Peringkat Member Paling Sering Order.
              </h2>
              <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-400 sm:text-sm">
                Peringkat diurutkan otomatis berdasarkan{" "}
                <strong>frekuensi order terbanyak</strong>, jumlah order
                selesai, dan total poin loyalitas.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#1D1D1F] dark:text-slate-100">
                <Users className="h-3.5 w-3.5 text-sky-500" />
                {leaderboardData.totalMembers} Member Aktif
              </span>
              {myRank && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                  <Crown className="h-3.5 w-3.5" />
                  Posisimu: #{myRank.rank}
                </span>
              )}
            </div>
          </div>

          {/* Personal Rank Spotlight + Ranking Rules */}
          <div className="mt-5 grid gap-4 lg:grid-cols-12">
            {/* Your Current Standing */}
            <div className="rounded-3xl border border-sky-500/20 bg-gradient-to-br from-sky-500/10 via-indigo-500/[0.06] to-transparent p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  Status Peringkat Kamu
                </span>
                <span className="text-2xl">
                  {myRank ? getRankMedal(myRank.rank) : "🧭"}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <p className="text-3xl font-black tracking-tight text-[#1D1D1F] dark:text-white">
                  Peringkat #{myRank?.rank || 1}
                </p>
                <span className="text-xs font-semibold text-[#6E6E73] dark:text-slate-400">
                  dari {leaderboardData.totalMembers} member
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                <span className="rounded-full bg-white/80 px-3 py-1 text-[#1D1D1F] shadow-sm dark:bg-white/10 dark:text-white">
                  📦 {myRank?.total_orders ?? 0}x Total Order
                </span>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-700 dark:text-emerald-300">
                  ✅ {myRank?.completed_orders ?? 0}x Selesai
                </span>
                <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-indigo-700 dark:text-indigo-200">
                  ✨ {member.lifetime_points} Lifetime Poin
                </span>
              </div>

              <div className="mt-3.5 flex items-start gap-2 rounded-2xl bg-white/75 p-3 text-xs text-[#424245] dark:bg-[#222224]/80 dark:text-slate-200">
                <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                <span>
                  {myRank && myRank.rank === 1 && myRank.total_orders > 0 ? (
                    <>
                      <strong>Keren!</strong> Kamu sedang memimpin di puncak{" "}
                      <strong>Peringkat #1 Member Tersering</strong> ALAMDA
                      CREACTIVE STUDIO!
                    </>
                  ) : nextAbove ? (
                    <>
                      Tambah{" "}
                      <strong>{ordersNeededToClimb} order lagi</strong> untuk
                      menyalip Peringkat #{nextAbove.rank} (
                      <strong>{nextAbove.full_name}</strong>)!
                    </>
                  ) : (
                    <>
                      Yuk buat order pertamamu supaya langsung memimpin{" "}
                      <strong>Top #1 Member Tersering</strong>!
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Tier & Ranking Ladder Breakdown */}
            <div className="grid gap-3 sm:grid-cols-3 lg:col-span-7">
              {MEMBER_TIERS.map((t) => {
                const isCurrent = tier.id === t.id;
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "flex flex-col justify-between rounded-3xl border p-4 transition-all",
                      isCurrent
                        ? "border-black/20 bg-white/85 shadow-sm dark:bg-white/[0.07]"
                        : "border-black/[0.06] bg-white/60 dark:border-white/10 dark:bg-white/[0.03]"
                    )}
                    style={
                      isCurrent
                        ? { borderColor: "var(--neon-border)" }
                        : undefined
                    }
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{t.emoji}</span>
                        {isCurrent && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: "var(--accent-color)" }}
                          >
                            Level Kamu
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                        {t.name}
                      </h3>
                      <p
                        className="mt-0.5 text-[11px] font-bold"
                        style={{ color: "var(--accent-color)" }}
                      >
                        {t.minPoints === 0
                          ? "0 – 49 Poin"
                          : t.nextTierPoints
                          ? `${t.minPoints} – ${t.nextTierPoints - 1} Poin`
                          : `${t.minPoints}+ Poin`}
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[#6E6E73] dark:text-slate-400">
                        {t.perkLabel}
                      </p>
                    </div>
                    <p className="mt-3 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                      Multiplier {t.bonusMultiplier}x Poin
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Top Members Leaderboard List */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#6E6E73] dark:text-slate-300">
                Papan Peringkat Live (Top {leaderboardData.leaderboard.length}{" "}
                Member Tersering)
              </h3>
              <span className="text-[11px] text-[#86868B] dark:text-slate-400">
                Data diperbarui real-time
              </span>
            </div>

            {leaderboardData.leaderboard.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-black/10 py-8 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
                Belum ada data peringkat member.
              </p>
            ) : (
              <div className="space-y-2.5">
                {leaderboardData.leaderboard.map((entry) => {
                  const entryTier = getMemberTier(entry.lifetime_points);
                  const isTop1 = entry.rank === 1;
                  const isTop2 = entry.rank === 2;
                  const isTop3 = entry.rank === 3;

                  return (
                    <div
                      key={entry.member_id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all sm:px-4",
                        entry.is_current_member
                          ? "bg-white/85 ring-1 dark:bg-white/[0.07]"
                          : isTop1
                          ? "border-amber-400/45 bg-amber-400/[0.10] dark:border-amber-400/35 dark:bg-amber-400/[0.08]"
                          : isTop2
                          ? "border-slate-400/35 bg-slate-400/[0.08] dark:border-slate-300/25 dark:bg-white/[0.05]"
                          : isTop3
                          ? "border-orange-400/35 bg-orange-400/[0.08] dark:border-orange-400/25 dark:bg-orange-400/[0.06]"
                          : "border-black/[0.06] bg-white/65 dark:border-white/10 dark:bg-[#222224]/70"
                      )}
                      style={
                        entry.is_current_member
                          ? { borderColor: "var(--neon-border)" }
                          : undefined
                      }
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {/* Rank Badge */}
                        <div
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-black",
                            isTop1
                              ? "bg-amber-400/25 text-lg text-amber-700 dark:text-amber-200"
                              : isTop2
                              ? "bg-slate-300/30 text-lg text-slate-700 dark:text-slate-200"
                              : isTop3
                              ? "bg-orange-400/25 text-lg text-orange-700 dark:text-orange-200"
                              : "bg-black/[0.06] text-xs text-[#6E6E73] dark:bg-white/10 dark:text-slate-300"
                          )}
                        >
                          {getRankMedal(entry.rank)}
                        </div>

                        {/* Avatar */}
                        <MemberAvatar
                          src={entry.avatar_url}
                          name={entry.full_name}
                          sizeClass="h-11 w-11 text-xs"
                        />

                        {/* Name + IG + Bio */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                              {entry.full_name}
                            </p>
                            {entry.is_current_member && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                                style={{ backgroundColor: "var(--accent-color)" }}
                              >
                                Kamu
                              </span>
                            )}
                            <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#424245] dark:bg-white/10 dark:text-slate-200">
                              {entryTier.emoji} {entryTier.name}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-[#6E6E73] dark:text-slate-400">
                            {entry.instagram_username || entry.member_code}
                            {entry.bio ? ` · ${entry.bio}` : ""}
                          </p>
                        </div>
                      </div>

                      {/* Order Count & Lifetime Points */}
                      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <div className="rounded-2xl bg-[#1D1D1F] px-3 py-1.5 text-center text-white dark:bg-sky-400/20 dark:text-sky-100">
                          <p className="text-sm font-black leading-none">
                            {entry.total_orders}x
                          </p>
                          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider opacity-75">
                            Order
                          </p>
                        </div>
                        <div className="min-w-[66px] text-right">
                          <p className="text-sm font-black text-[#1D1D1F] dark:text-white">
                            {entry.lifetime_points}
                          </p>
                          <p className="text-[10px] font-semibold text-[#6E6E73] dark:text-slate-400">
                            Poin
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 2B. KARYA SAYA DI MEMBER AREA (HALAMAN KHUSUS KOMUNITAS MEMBER, +15 POIN) */}
        <section className="liquid-glass-card rounded-[34px] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-200">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  Halaman Khusus Member Area · Bonus +
                  {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin per Order
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
                Karya Saya di Member Area ({memberShowcases.length}) 📸
              </h2>
              <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-400 sm:text-sm">
                Sudah menerima hasil desain dari ALAMDA CREACTIVE STUDIO? Upload
                di halaman khusus <strong>Member Area</strong> untuk pamer karya
                bareng member lain &amp; langsung dapat{" "}
                <strong>+{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin</strong>!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/member-area"
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-xs font-bold text-[#1D1D1F] transition-transform hover:scale-[1.02] dark:text-sky-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka Halaman Member Area
              </Link>
              {eligibleOrders.length > 0 ? (
                <button
                  type="button"
                  onClick={() => openNewShowcaseUpload()}
                  className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-white transition-all active:scale-95"
                >
                  <Upload className="h-4 w-4" />
                  Upload ke Member Area (+{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(true)}
                  className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Order Dulu untuk Upload Karya
                </button>
              )}
            </div>
          </div>

          {memberShowcases.length === 0 ? (
            <div className="mt-5 rounded-3xl border border-dashed border-black/10 bg-white/45 px-6 py-10 text-center dark:border-white/10 dark:bg-white/[0.02]">
              <Layers className="mx-auto h-9 w-9 text-sky-500/70" />
              <h3 className="mt-2.5 text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                Belum Ada Hasil Desain yang Kamu Upload di Member Area
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#6E6E73] dark:text-slate-400">
                {eligibleOrders.length > 0
                  ? `Kamu punya ${eligibleOrders.length} pesanan aktif! Upload hasil desainmu ke halaman khusus Member Area untuk klaim +${PORTFOLIO_UPLOAD_BONUS_POINTS} Poin gratis.`
                  : "Setelah kamu melakukan pemesanan di ALAMDA CREACTIVE STUDIO, kamu bisa mengupload hasil desainnya di halaman khusus Member Area dan mendapatkan bonus poin!"}
              </p>
              {eligibleOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => openNewShowcaseUpload()}
                  className="liquid-glass-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Karya Pertama ke Member Area (+
                  {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                </button>
              )}
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {memberShowcases.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-[26px] border border-black/[0.07] bg-white/75 shadow-sm transition-all hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#222224]/80"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#161616]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.cover_image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                      Tayang di Member Area
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      {item.slide_count}{" "}
                      {item.media_type === "instastory" ? "Story" : "Slide"}
                    </span>
                  </div>

                  <div className="p-4">
                    <p className="text-[11px] font-bold text-sky-600 dark:text-sky-300">
                      {getCategoryEmoji(item.category)} {item.category} ·{" "}
                      {item.order_code}
                    </p>
                    <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#6E6E73] dark:text-slate-400">
                      {item.caption}
                    </p>

                    <div className="mt-3.5 flex items-center gap-2 border-t border-black/[0.06] pt-3 dark:border-white/10">
                      <Link
                        href="/member-area"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-sky-500/15 px-3 py-1.5 text-[11px] font-bold text-sky-700 transition-colors hover:bg-sky-500/25 dark:bg-sky-400/20 dark:text-sky-200"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Lihat di Member Area (❤️ {item.likes_count || 0})
                      </Link>
                      <button
                        type="button"
                        disabled={deletingShowcaseId === item.id}
                        onClick={() => handleDeleteMemberShowcase(item)}
                        className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600 transition-colors hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-300"
                        title="Hapus karya"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. KATALOG TUKAR POIN (REWARD STORE) */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#6E6E73] dark:text-sky-300/80">
                Katalog Hadiah Loyalitas
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
                Tukar Poin Jadi Desain Gratis &amp; Diskon 🎁
              </h2>
            </div>
            <span className="liquid-glass-pill rounded-full px-4 py-1.5 text-xs font-bold text-[#1D1D1F] dark:text-sky-200">
              Saldo kamu: {member.points_balance} Poin
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {REWARD_CATALOG.map((reward) => {
              const canRedeem = member.points_balance >= reward.pointsCost;
              const missing = Math.max(
                0,
                reward.pointsCost - member.points_balance
              );
              const barPct = Math.min(
                100,
                Math.round((member.points_balance / reward.pointsCost) * 100)
              );

              return (
                <div
                  key={reward.id}
                  className={cn(
                    "liquid-glass-card relative flex flex-col justify-between rounded-[28px] p-5 transition-all duration-300 hover:-translate-y-1",
                    canRedeem &&
                      "ring-1 ring-sky-500/35 dark:ring-sky-400/40"
                  )}
                >
                  {reward.badge && (
                    <span className="absolute right-4 top-4 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-700 dark:bg-sky-400/20 dark:text-sky-200">
                      {reward.badge}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-2xl">
                        {reward.emoji}
                      </span>
                      <div>
                        <p
                          className="text-lg font-black leading-tight"
                          style={{ color: "var(--accent-color)" }}
                        >
                          {reward.pointsCost} Poin
                        </p>
                        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {reward.valueLabel}
                        </p>
                      </div>
                    </div>

                    <h3 className="mt-4 text-base font-extrabold text-[#1D1D1F] dark:text-white">
                      {reward.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73] dark:text-slate-400">
                      {reward.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    {!canRedeem && (
                      <div className="mb-2.5">
                        <div className="mb-1 flex justify-between text-[10px] font-semibold text-[#86868B] dark:text-slate-400">
                          <span>Progress poin</span>
                          <span>Kurang {missing} poin lagi</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10">
                          <div
                            className="h-full rounded-full bg-sky-500/70"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!canRedeem || redeemingId === reward.id}
                      onClick={() =>
                        handleRedeem(reward.id, reward.title, reward.pointsCost)
                      }
                      className={cn(
                        "flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold transition-all",
                        canRedeem
                          ? "liquid-glass-btn-primary text-white active:scale-95"
                          : "cursor-not-allowed bg-black/[0.06] text-[#86868B] dark:bg-white/[0.06] dark:text-slate-500"
                      )}
                    >
                      {redeemingId === reward.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Menukar...
                        </>
                      ) : canRedeem ? (
                        <>
                          <Gift className="h-3.5 w-3.5" />
                          Tukar {reward.pointsCost} Poin Sekarang
                        </>
                      ) : (
                        `Butuh ${missing} Poin Lagi`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. VOUCHER SAYA */}
        <section className="liquid-glass-card rounded-[32px] p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Ticket className="h-5 w-5 text-sky-500" />
              <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Voucher Hadiah Saya ({activeVouchers.length} Aktif)
              </h2>
            </div>
          </div>

          {activeVouchers.length === 0 && usedVouchers.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-black/10 py-8 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
              Belum ada voucher. Kumpulkan poin dari setiap order selesai lalu
              tukarkan hadiah di katalog atas!
            </p>
          ) : (
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {activeVouchers.map((v) => (
                <div
                  key={v.code}
                  className="flex flex-col justify-between rounded-2xl border border-sky-500/25 bg-sky-500/[0.07] p-4 dark:bg-sky-500/10"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                        Aktif · Siap Dipakai
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(v.code)}
                        className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#1D1D1F] hover:opacity-75 dark:text-sky-200"
                      >
                        {copiedCode === v.code ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            Disalin!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            {v.code}
                          </>
                        )}
                      </button>
                    </div>
                    <h3 className="mt-2.5 text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                      {v.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-300">
                      {v.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseVoucherForOrder(v.code)}
                    className="liquid-glass-btn-primary mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold text-white"
                  >
                    Pakai Voucher di Form Order
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {usedVouchers.map((v) => (
                <div
                  key={v.code}
                  className="rounded-2xl border border-black/[0.06] bg-white/50 p-4 opacity-70 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-[10px] font-bold text-[#6E6E73] dark:bg-white/10 dark:text-slate-400">
                      Sudah Dipakai{" "}
                      {v.used_order_code ? `· ${v.used_order_code}` : ""}
                    </span>
                    <span className="font-mono text-xs text-[#86868B] line-through">
                      {v.code}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#1D1D1F] dark:text-slate-300">
                    {v.title}
                  </h3>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. RIWAYAT ORDER & RIWAYAT POIN */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Riwayat Order Member */}
          <div className="liquid-glass-card rounded-[32px] p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-sky-500" />
              <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Riwayat Order Saya ({orders.length})
              </h2>
            </div>

            {orders.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-black/10 py-10 text-center dark:border-white/10">
                <p className="text-xs text-[#6E6E73] dark:text-slate-400">
                  Belum ada order tercatat di akun member ini.
                </p>
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(true)}
                  className="liquid-glass-btn-primary mt-3 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white"
                >
                  Buat Order Pertama ✨
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((ord) => {
                  const statusMeta =
                    ORDER_STATUS_OPTIONS.find((s) => s.value === ord.status) ||
                    ORDER_STATUS_OPTIONS[0];
                  const detailSummary = Object.values(ord.moment_details || {})
                    .slice(0, 2)
                    .join(" · ");
                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-black/[0.06] bg-white/70 p-4 dark:border-white/10 dark:bg-[#222224]/75"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#1D1D1F] dark:text-sky-200">
                          {ord.order_code}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            statusMeta.badgeClass
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-bold text-[#1D1D1F] dark:text-white">
                        {getCategoryEmoji(ord.moment_category)}{" "}
                        {ord.moment_category}
                        {detailSummary ? ` — ${detailSummary}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-slate-400">
                        {ord.service_type === "instastory"
                          ? `Instastory · ${ord.quantity} Story`
                          : `Feed Carousel · ${ord.quantity} Slide`}{" "}
                        · {formatRupiah(ord.estimated_total)}
                        {ord.voucher_code ? ` · 🎟️ ${ord.voucher_code}` : ""}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-2 text-[11px] dark:border-white/10">
                        <span className="text-[#86868B] dark:text-slate-400">
                          {formatDateTimeId(ord.created_at)}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {ord.status !== "dibatalkan" &&
                            (uploadedOrderCodes.includes(ord.order_code) ? (
                              <Link
                                href="/member-area"
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                              >
                                <Check className="h-3 w-3" />
                                Tayang di Member Area
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openNewShowcaseUpload(ord.order_code)
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-[10px] font-extrabold text-sky-700 transition-colors hover:bg-sky-500/25 dark:bg-sky-400/20 dark:text-sky-200"
                              >
                                <Upload className="h-3 w-3" />
                                Upload ke Member Area (+
                                {PORTFOLIO_UPLOAD_BONUS_POINTS} Poin)
                              </button>
                            ))}

                          {(ord.points_earned || 0) > 0 && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-bold",
                                ord.points_awarded
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-amber-600 dark:text-amber-300"
                              )}
                            >
                              {ord.points_awarded ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />+
                                  {ord.points_earned} Poin Masuk
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3.5 w-3.5" />+
                                  {ord.points_earned} Poin (Menunggu Selesai)
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Riwayat Transaksi Poin */}
          <div className="liquid-glass-card rounded-[32px] p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-indigo-500" />
              <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Riwayat Poin
              </h2>
            </div>

            {transactions.length === 0 ? (
              <p className="mt-4 py-8 text-center text-xs text-[#6E6E73] dark:text-slate-400">
                Belum ada riwayat poin.
              </p>
            ) : (
              <div className="mt-4 max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {transactions.map((tx) => {
                  const isPositive = tx.points > 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-start justify-between gap-3 rounded-2xl bg-white/65 p-3 dark:bg-[#222224]/70"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-snug text-[#1D1D1F] dark:text-slate-100">
                          {tx.description}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#86868B] dark:text-slate-400">
                          {formatDateTimeId(tx.created_at)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black tabular-nums",
                          isPositive
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                        )}
                      >
                        {isPositive ? `+${tx.points}` : tx.points}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* EDIT PROFILE MODAL (Nama, Bio, Foto Profil, Sosmed) */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="liquid-glass-modal relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[32px] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition-colors hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/10 dark:text-slate-300 dark:hover:text-white"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>

            <h2 className="text-xl font-extrabold text-[#1D1D1F] dark:text-white">
              Edit Profil Member ✨
            </h2>
            <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-400">
              Nama, bio, dan foto profilmu akan tampil di Kartu Member &amp;
              Papan Peringkat Member Tersering.
            </p>

            {/* Foto Profil Upload Row */}
            <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-black/[0.07] bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.04]">
              <MemberAvatar
                src={editAvatarUrl}
                name={editName || member.full_name}
                sizeClass="h-16 w-16 text-lg"
              />
              <div className="flex-1 space-y-2">
                <p className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                  Foto Profil
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Mengupload...
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        {editAvatarUrl ? "Ganti Foto" : "Upload Foto"}
                      </>
                    )}
                  </button>
                  {editAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setEditAvatarUrl(null)}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/25 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[#86868B] dark:text-slate-400">
                  JPG, PNG, atau WebP (otomatis terpotong rapi 1:1 · maks. 5 MB)
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nama panggilan atau nama lengkapmu"
                  className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                    Bio Singkat
                  </label>
                  <span className="text-[10px] font-semibold text-[#86868B]">
                    {editBio.length}/160
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={160}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Contoh: Pendaki santai & pecinta visual estetik 🏔️✨"
                  className="w-full resize-none rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                    Username Instagram
                  </label>
                  <div className="relative">
                    <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                    <input
                      type="text"
                      value={editIg}
                      onChange={(e) => setEditIg(e.target.value)}
                      placeholder="@username_ig"
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                    Username TikTok (Opsional)
                  </label>
                  <div className="relative">
                    <Music2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                    <input
                      type="text"
                      value={editTiktok}
                      onChange={(e) => setEditTiktok(e.target.value)}
                      placeholder="@username_tiktok"
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                  No. WhatsApp (Opsional)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
                  <input
                    type="tel"
                    value={editWa}
                    onChange={(e) => setEditWa(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                  />
                </div>
              </div>

              {profileError && (
                <p className="rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  {profileError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="liquid-glass-pill rounded-full px-5 py-2.5 text-xs font-bold text-[#6E6E73] dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan Perubahan Profil"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Area Upload Modal */}
      <MemberAreaUploadModal
        isOpen={showcaseModalOpen}
        orders={orders}
        uploadedOrderCodes={uploadedOrderCodes}
        initialOrderCode={showcaseOrderCode}
        memberHandle={member.instagram_username}
        onClose={() => setShowcaseModalOpen(false)}
        onSaved={({ post, member: updatedMem, pointsAwarded }) => {
          setMemberShowcases((prev) => [post, ...prev]);
          if (updatedMem) {
            setMember(updatedMem);
          }
          if (pointsAwarded && pointsAwarded > 0) {
            setTransactions((prev) => [
              {
                id: `local-show-${Date.now()}`,
                member_id: member.id,
                type: "bonus",
                points: pointsAwarded,
                description: `📸 Bonus upload karya di Member Area: "${post.title}"`,
                order_code: post.order_code,
                created_at: new Date().toISOString(),
              },
              ...prev,
            ]);
          }
          setShowcaseModalOpen(false);
          showToast(
            pointsAwarded && pointsAwarded > 0
              ? `Karya tayang di Member Area & kamu dapat +${pointsAwarded} Poin! 🎉`
              : `Karya "${post.title}" berhasil diupload di Member Area! 🚀`
          );
          router.refresh();
        }}
      />

      {/* Direct Member Order Modal right inside Dashboard */}
      <OrderFormModal
        isOpen={orderModalOpen}
        selectedPreset={{ serviceType: "feed", quantity: 10 }}
        member={member}
        initialVoucherCode={preselectedVoucher}
        onClose={() => {
          setOrderModalOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
