"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users,
  ShoppingBag,
  Wallet,
  Clock,
  Search,
  Download,
  RefreshCw,
  LogOut,
  ExternalLink,
  Instagram,
  Music2,
  Zap,
  Film,
  Layers,
  Smartphone,
  FolderOpen,
  Trash2,
  Check,
  Save,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Award,
  Ticket,
  Gift,
  Plus,
  Trophy,
  Eye,
  FileText,
} from "lucide-react";
import {
  ClientOrder,
  getCategoryEmoji,
  MemberPublic,
  MemberShowcasePost,
  ORDER_STATUS_OPTIONS,
  OrderStatus,
  PointTransaction,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
  SiteSettings,
} from "@/types/database";
import { getMemberTier } from "@/lib/loyalty";
import { AdminClientDashboardModal } from "@/components/admin/AdminClientDashboardModal";
import { AdminManualOrderModal } from "@/components/admin/AdminManualOrderModal";
import { AdminInvoiceModal } from "@/components/admin/AdminInvoiceModal";
import { ThemeModeToggle } from "@/components/providers/SiteThemeProvider";
import { cn, formatRupiah, normalizeExternalUrl } from "@/lib/utils";

interface AdminOrdersClientProps {
  initialOrders: ClientOrder[];
  initialMembers?: MemberPublic[];
  initialMemberShowcases?: MemberShowcasePost[];
  initialPointTransactions?: PointTransaction[];
  settings: SiteSettings;
  adminEmail?: string;
  storageMode?: "supabase" | "local";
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

function getStatusMeta(status: OrderStatus) {
  return (
    ORDER_STATUS_OPTIONS.find((s) => s.value === status) ||
    ORDER_STATUS_OPTIONS[0]
  );
}

export function AdminOrdersClient({
  initialOrders,
  initialMembers = [],
  initialMemberShowcases = [],
  initialPointTransactions = [],
  settings,
  adminEmail,
  storageMode = "local",
}: AdminOrdersClientProps) {
  const router = useRouter();
  const [activeView, setActiveView] = useState<"orders" | "members">("orders");
  const [orders, setOrders] = useState<ClientOrder[]>(initialOrders);
  const [members, setMembers] = useState<MemberPublic[]>(initialMembers);
  const [inspectMemberId, setInspectMemberId] = useState<string | null>(null);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<ClientOrder | null>(null);

  // Auto-open Manual Order modal when navigated via /admin/orders?new=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") {
      setManualOrderOpen(true);
      params.delete("new");
      const nextUrl =
        window.location.pathname +
        (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", nextUrl);
    }
  }, []);

  const rankedMembers = useMemo(() => {
    return [...members]
      .map((m) => {
        const memOrders = orders.filter(
          (o) => o.member_id === m.id && o.status !== "dibatalkan"
        );
        const completedCount = memOrders.filter(
          (o) => o.status === "selesai"
        ).length;
        const uploadsCount = initialMemberShowcases.filter(
          (s) => s.member_id === m.id
        ).length;
        return {
          member: m,
          totalOrders: memOrders.length,
          completedOrders: completedCount,
          uploadsCount,
        };
      })
      .sort((a, b) => {
        if (b.totalOrders !== a.totalOrders) return b.totalOrders - a.totalOrders;
        if (b.completedOrders !== a.completedOrders)
          return b.completedOrders - a.completedOrders;
        return (b.member.lifetime_points || 0) - (a.member.lifetime_points || 0);
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [members, orders, initialMemberShowcases]);

  const inspectedClient = inspectMemberId
    ? rankedMembers.find((r) => r.member.id === inspectMemberId) || null
    : null;
  const [memberSearch, setMemberSearch] = useState("");
  const [pointDeltaDrafts, setPointDeltaDrafts] = useState<
    Record<string, { delta: string; desc: string }>
  >({});
  const [adjustingMemberId, setAdjustingMemberId] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"semua" | OrderStatus>(
    "semua"
  );
  const [categoryFilter, setCategoryFilter] = useState<
    "Semua" | PortfolioCategory
  >("Semua");
  const [onlyFastTrack, setOnlyFastTrack] = useState(false);

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const o of initialOrders) {
      map[o.id] = o.admin_notes || "";
    }
    return map;
  });
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as ClientOrder[];
        setOrders(data);
        const nextDrafts: Record<string, string> = {};
        for (const o of data) nextDrafts[o.id] = o.admin_notes || "";
        setNoteDrafts(nextDrafts);
        showToast("Database order diperbarui.");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setSavingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        showToast("Gagal memperbarui status order.");
        return;
      }
      const updated = (await res.json()) as ClientOrder & {
        points_just_awarded?: number;
      };
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );
      if (updated.points_just_awarded && updated.points_just_awarded > 0) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === updated.member_id
              ? {
                  ...m,
                  points_balance:
                    m.points_balance + updated.points_just_awarded!,
                  lifetime_points:
                    m.lifetime_points + updated.points_just_awarded!,
                }
              : m
          )
        );
        showToast(
          `Selesai! +${updated.points_just_awarded} Poin otomatis masuk ke akun member 🎉`
        );
      } else {
        showToast(`Status diubah ke "${getStatusMeta(nextStatus).label}".`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleAdjustMemberPoints = async (memberId: string) => {
    const draft = pointDeltaDrafts[memberId];
    const delta = parseInt(draft?.delta || "0", 10);
    if (!delta || Number.isNaN(delta)) {
      showToast("Masukkan angka poin (mis. 25 atau -10).");
      return;
    }

    setAdjustingMemberId(memberId);
    try {
      const res = await fetch(`/api/admin/members/${memberId}/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          delta,
          description: draft?.desc?.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        member?: MemberPublic;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.member) {
        showToast(data.error || "Gagal menyesuaikan poin.");
        return;
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? data.member! : m))
      );
      setPointDeltaDrafts((prev) => ({
        ...prev,
        [memberId]: { delta: "", desc: "" },
      }));
      showToast(
        `Berhasil! Poin member diperbarui (${delta > 0 ? `+${delta}` : delta} Poin).`
      );
    } finally {
      setAdjustingMemberId(null);
    }
  };

  const handleSaveAdminNote = async (orderId: string) => {
    setSavingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_notes: noteDrafts[orderId] || "" }),
      });
      if (!res.ok) {
        showToast("Gagal menyimpan catatan admin.");
        return;
      }
      const updated = (await res.json()) as ClientOrder;
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );
      showToast("Catatan internal disimpan.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteOrder = async (order: ClientOrder) => {
    const confirmed = window.confirm(
      `Hapus data order ${order.order_code} (${order.client_name}) dari database?`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Gagal menghapus data order.");
      return;
    }
    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    showToast(`Order ${order.order_code} dihapus.`);
  };

  // KPI & Dashboard Analytics Calculations
  const stats = useMemo(() => {
    const nonCancelled = orders.filter((o) => o.status !== "dibatalkan");
    const uniqueClients = new Set(
      orders.map((o) =>
        (o.instagram_username || o.client_name).trim().toLowerCase()
      )
    ).size;
    const totalEstimatedRevenue = nonCancelled.reduce(
      (sum, o) => sum + (o.estimated_total || 0),
      0
    );
    const completedRevenue = orders
      .filter((o) => o.status === "selesai")
      .reduce((sum, o) => sum + (o.estimated_total || 0), 0);
    const newCount = orders.filter((o) => o.status === "baru").length;
    const activeCount = orders.filter((o) =>
      ["baru", "diproses", "revisi", "acc_menunggu_bayar"].includes(o.status)
    ).length;
    const completedCount = orders.filter((o) => o.status === "selesai").length;
    const fastTrackCount = nonCancelled.filter((o) => o.use_fast_track).length;
    const addonCount = nonCancelled.filter((o) => o.include_addon).length;
    const feedCount = nonCancelled.filter(
      (o) => o.service_type === "feed"
    ).length;
    const storyCount = nonCancelled.filter(
      (o) => o.service_type === "instastory"
    ).length;

    const categoryBreakdown = PORTFOLIO_CATEGORY_OPTIONS.map((cat) => {
      const count = orders.filter(
        (o) => o.moment_category === cat.value
      ).length;
      const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
      return { ...cat, count, pct };
    }).sort((a, b) => b.count - a.count);

    return {
      totalOrders: orders.length,
      uniqueClients,
      totalEstimatedRevenue,
      completedRevenue,
      newCount,
      activeCount,
      completedCount,
      fastTrackCount,
      addonCount,
      feedCount,
      storyCount,
      categoryBreakdown,
    };
  }, [orders]);

  // Filtered Orders for Database View
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "semua" && order.status !== statusFilter) {
        return false;
      }
      if (
        categoryFilter !== "Semua" &&
        order.moment_category !== categoryFilter
      ) {
        return false;
      }
      if (onlyFastTrack && !order.use_fast_track) {
        return false;
      }
      if (!q) return true;

      const detailsBlob = Object.entries(order.moment_details || {})
        .map(([k, v]) => `${k} ${v}`)
        .join(" ")
        .toLowerCase();

      return (
        order.order_code.toLowerCase().includes(q) ||
        order.client_name.toLowerCase().includes(q) ||
        order.instagram_username.toLowerCase().includes(q) ||
        (order.tiktok_username || "").toLowerCase().includes(q) ||
        order.moment_category.toLowerCase().includes(q) ||
        order.design_concept.toLowerCase().includes(q) ||
        detailsBlob.includes(q) ||
        (order.notes || "").toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter, categoryFilter, onlyFastTrack]);

  // Export CSV (UTF-8 BOM for clean Excel compatibility)
  const handleExportCsv = () => {
    const headers = [
      "Kode Order",
      "Tanggal Masuk",
      "Status",
      "Nama Klien",
      "Instagram",
      "TikTok",
      "Kategori Momen",
      "Detail Khusus Kategori",
      "Konsep Desain",
      "Layanan",
      "Jumlah",
      "Add-On Grading",
      "Fast Track",
      "Estimasi Total (Rp)",
      "Link Drive",
      "Catatan Klien",
      "Catatan Admin",
    ];

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filteredOrders.map((o) => {
      const detailsStr = Object.entries(o.moment_details || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
      return [
        o.order_code,
        formatDateTimeId(o.created_at),
        getStatusMeta(o.status).label,
        o.client_name,
        o.instagram_username,
        o.tiktok_username || "-",
        o.moment_category,
        detailsStr || "-",
        o.design_concept,
        o.service_type === "instastory" ? "Instastory" : "Feed Carousel",
        o.quantity,
        o.include_addon ? "Ya" : "Tidak",
        o.use_fast_track ? "Ya (Fast Track)" : "Reguler",
        o.estimated_total,
        o.drive_link || "-",
        o.notes || "-",
        o.admin_notes || "-",
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csvContent = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `alamda-studio-database-klien-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Berhasil export ${filteredOrders.length} data order ke CSV!`);
  };

  return (
    <div className="min-h-screen bg-transparent pb-20">
      {/* Floating Liquid Glass Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/75 backdrop-blur-2xl dark:border-white/12 dark:bg-[#181818]/80">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="liquid-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1F] transition-transform hover:scale-105 dark:text-white"
              title="Kembali ke Dashboard Studio"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold leading-tight text-[#1D1D1F] dark:text-white">
                  Database Klien &amp; Dashboard Order
                </h1>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 sm:inline-flex">
                  <ShieldCheck className="h-3 w-3" />
                  Khusus Administrator
                </span>
              </div>
              <p className="text-[11px] text-[#6E6E73] dark:text-slate-400">
                ALAMDA CREACTIVE STUDIO ·{" "}
                {storageMode === "supabase"
                  ? `${adminEmail || "Administrator"} · Supabase Cloud`
                  : `${adminEmail || "Administrator"} · Database Lokal Persisten`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeModeToggle compact />
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-white"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setManualOrderOpen(true)}
              className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-white transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Pesanan</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredOrders.length === 0}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#1D1D1F] disabled:opacity-45 dark:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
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

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-7 sm:px-6 lg:px-8">
        {/* 1. KPI ANALYTICS CARDS (Responsive Mobile 2-col -> iPad 2-col -> PC 4-col) */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-5">
          <div className="liquid-glass-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                <ShoppingBag className="h-5 w-5" />
              </span>
              {stats.newCount > 0 && (
                <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {stats.newCount} Baru
                </span>
              )}
            </div>
            <p className="mt-4 text-xs font-medium text-[#6E6E73] dark:text-slate-400">
              Total Order Masuk
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
              {stats.totalOrders}
            </p>
            <p className="mt-1 text-[11px] text-[#86868B] dark:text-slate-400">
              ⚡ {stats.fastTrackCount} Fast Track · 🎞️ {stats.addonCount} Add-On
            </p>
          </div>

          <div className="liquid-glass-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                <Users className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                Database Aktif
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-[#6E6E73] dark:text-slate-400">
              Total Klien Unik
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
              {stats.uniqueClients}
            </p>
            <p className="mt-1 text-[11px] text-[#86868B] dark:text-slate-400">
              Feed: {stats.feedCount} · Story: {stats.storyCount}
            </p>
          </div>

          <div className="liquid-glass-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <Wallet className="h-5 w-5" />
              </span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-4 text-xs font-medium text-[#6E6E73] dark:text-slate-400">
              Estimasi Total Omzet
            </p>
            <p className="mt-0.5 truncate text-xl font-black tracking-tight text-[#1D1D1F] dark:text-white sm:text-2xl">
              {formatRupiah(stats.totalEstimatedRevenue)}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              Lunas: {formatRupiah(stats.completedRevenue)}
            </p>
          </div>

          <div className="liquid-glass-card rounded-[26px] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <Clock className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {stats.completedCount} Selesai
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-[#6E6E73] dark:text-slate-400">
              Antrean Sedang Berjalan
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
              {stats.activeCount}
            </p>
            <p className="mt-1 text-[11px] text-[#86868B] dark:text-slate-400">
              Baru, Diproses, Revisi &amp; ACC
            </p>
          </div>
        </section>

        {/* 2. MINI DASHBOARD ANALYTICS (Category Distribution + Status Breakdown) */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="liquid-glass-card rounded-[28px] p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-sky-500" />
                <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                  Statistik Kategori Momen Klien
                </h2>
              </div>
              <span className="text-xs text-[#86868B] dark:text-slate-400">
                Dari {stats.totalOrders} pesanan
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {stats.categoryBreakdown.map((cat) => (
                <div key={cat.value} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D1D1F] dark:text-slate-200">
                      {cat.emoji} {cat.label}
                    </span>
                    <span className="font-bold text-[#6E6E73] dark:text-slate-300">
                      {cat.count} order ({cat.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(cat.pct, cat.count > 0 ? 6 : 0)}%`,
                        backgroundColor: "var(--accent-color)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-5 sm:p-6 lg:col-span-5">
            <div>
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                Ringkasan Pipeline Status Order
              </h2>
              <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-slate-400">
                Klik status di bawah untuk memfilter database klien secara cepat.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {ORDER_STATUS_OPTIONS.map((st) => {
                  const cnt = orders.filter((o) => o.status === st.value).length;
                  const active = statusFilter === st.value;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() =>
                        setStatusFilter(active ? "semua" : st.value)
                      }
                      className={cn(
                        "flex items-center justify-between rounded-2xl border p-3 text-left transition-all",
                        active
                          ? "border-sky-500 bg-sky-500/15 ring-1 ring-sky-500/40"
                          : "border-black/[0.06] bg-white/60 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                      )}
                    >
                      <span className="truncate text-xs font-semibold text-[#1D1D1F] dark:text-slate-200">
                        {st.shortLabel}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-black",
                          st.badgeClass
                        )}
                      >
                        {cnt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-3 text-xs dark:bg-white/[0.05]">
              <span className="text-[#6E6E73] dark:text-slate-300">
                Kelola Portfolio, Harga &amp; Testimoni?
              </span>
              <Link
                href="/admin"
                className="font-bold hover:underline"
                style={{ color: "var(--accent-color)" }}
              >
                Buka Studio →
              </Link>
            </div>
          </div>
        </section>

        {/* 2B. PAPAN PERINGKAT MEMBER TERSERING (NAMA, RANK & AKSES DASHBOARD KLIEN) */}
        {rankedMembers.length > 0 && (
          <section className="liquid-glass-card rounded-[28px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                  Peringkat Member Tersering — Nama, Rank &amp; Dashboard Klien
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#6E6E73] dark:text-slate-400">
                Klik klien untuk membuka Dashboard Klien lengkap
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {rankedMembers.slice(0, 5).map((entry) => {
                const tier = getMemberTier(entry.member.lifetime_points || 0);
                const medal =
                  entry.rank === 1
                    ? "🥇 #1"
                    : entry.rank === 2
                    ? "🥈 #2"
                    : entry.rank === 3
                    ? "🥉 #3"
                    : `#${entry.rank}`;
                return (
                  <button
                    key={entry.member.id}
                    type="button"
                    onClick={() => setInspectMemberId(entry.member.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-white/75 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-sky-500/40 hover:shadow-md dark:border-white/10 dark:bg-[#222224]/80 dark:hover:border-sky-400/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                          {medal}
                        </span>
                        <span className="text-[10px] font-extrabold text-sky-600 dark:text-sky-300">
                          {entry.totalOrders}x Order
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2.5">
                        {entry.member.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={entry.member.avatar_url}
                            alt={entry.member.full_name}
                            className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/20"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xs font-black text-white">
                            {entry.member.full_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#1D1D1F] dark:text-white">
                            {entry.member.full_name}
                          </p>
                          <p className="truncate text-[10px] text-[#6E6E73] dark:text-slate-400">
                            {entry.member.instagram_username || entry.member.member_code}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2 text-[10px] font-bold dark:border-white/10">
                      <span className="text-[#6E6E73] dark:text-slate-300">
                        {tier.emoji} {entry.member.points_balance} Poin
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sky-600 group-hover:underline dark:text-sky-300">
                        <Eye className="h-3 w-3" />
                        Detail
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. VIEW SWITCHER: DATABASE ORDER KLIEN vs DATABASE MEMBER & POIN */}
        <section className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView("orders")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all",
              activeView === "orders"
                ? "liquid-glass-btn-primary text-white"
                : "liquid-glass-pill text-[#1D1D1F] dark:text-slate-200"
            )}
          >
            <ShoppingBag className="h-4 w-4" />
            Database Order Klien ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveView("members")}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all",
              activeView === "members"
                ? "liquid-glass-btn-primary text-white"
                : "liquid-glass-pill text-[#1D1D1F] dark:text-slate-200"
            )}
          >
            <Award className="h-4 w-4" />
            Database Member &amp; Poin ({members.length})
          </button>
        </section>

        {activeView === "members" ? (
          <section className="space-y-4">
            <div className="liquid-glass-card rounded-[26px] p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Cari nama member, kode member (DAO-...), email, atau @instagram..."
                  className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            {members.length === 0 ? (
              <div className="liquid-glass-card rounded-[30px] px-6 py-16 text-center">
                <Award className="mx-auto h-10 w-10 text-[#86868B]" />
                <h3 className="mt-3 text-lg font-bold text-[#1D1D1F] dark:text-white">
                  Belum Ada Member Terdaftar
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-[#6E6E73] dark:text-slate-400">
                  Saat klien mendaftar melalui halaman <code>/login</code> atau{" "}
                  <code>/register</code>, akun member beserta saldo poin &amp;
                  vouchernya akan tampil otomatis di sini.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {[...members]
                  .sort((a, b) => {
                    const ordA = orders.filter(
                      (o) => o.member_id === a.id && o.status !== "dibatalkan"
                    ).length;
                    const ordB = orders.filter(
                      (o) => o.member_id === b.id && o.status !== "dibatalkan"
                    ).length;
                    if (ordB !== ordA) return ordB - ordA;
                    return (b.lifetime_points || 0) - (a.lifetime_points || 0);
                  })
                  .map((m, idx) => ({ ...m, _rank: idx + 1 }))
                  .filter((m) => {
                    const q = memberSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      m.full_name.toLowerCase().includes(q) ||
                      m.member_code.toLowerCase().includes(q) ||
                      m.email.toLowerCase().includes(q) ||
                      m.instagram_username.toLowerCase().includes(q) ||
                      (m.bio || "").toLowerCase().includes(q)
                    );
                  })
                  .map((m) => {
                    const tier = getMemberTier(m.lifetime_points || 0);
                    const memberOrderCount = orders.filter(
                      (o) => o.member_id === m.id && o.status !== "dibatalkan"
                    ).length;
                    const activeVouchersCount = (m.vouchers || []).filter(
                      (v) => v.status === "active"
                    ).length;
                    const draft = pointDeltaDrafts[m.id] || {
                      delta: "",
                      desc: "",
                    };
                    const rankMedal =
                      m._rank === 1
                        ? "🥇 #1"
                        : m._rank === 2
                        ? "🥈 #2"
                        : m._rank === 3
                        ? "🥉 #3"
                        : `#${m._rank}`;

                    return (
                      <div
                        key={m.id}
                        className="liquid-glass-card flex flex-col justify-between rounded-[28px] p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              {m.avatar_url ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={m.avatar_url}
                                  alt={m.full_name}
                                  className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-black/10 dark:ring-white/20"
                                />
                              ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-sm font-black text-white">
                                  {m.full_name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                                    {rankMedal}
                                  </span>
                                  <span className="rounded-full bg-[#1D1D1F] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-sky-400/20 dark:text-sky-200">
                                    {m.member_code}
                                  </span>
                                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-200">
                                    {tier.emoji} {tier.name}
                                  </span>
                                  {m.auth_provider === "google" && (
                                    <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                                      Google
                                    </span>
                                  )}
                                </div>
                                <h3 className="mt-1.5 truncate text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                                  {m.full_name}
                                </h3>
                                <p className="truncate text-xs text-[#6E6E73] dark:text-slate-400">
                                  {m.email}
                                  {m.instagram_username
                                    ? ` · ${m.instagram_username}`
                                    : ""}
                                  {m.whatsapp_number
                                    ? ` · WA: ${m.whatsapp_number}`
                                    : ""}
                                </p>
                                {m.bio && (
                                  <p className="mt-1 line-clamp-2 text-xs italic text-[#424245] dark:text-slate-300">
                                    &ldquo;{m.bio}&rdquo;
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="rounded-2xl bg-sky-500/15 px-3.5 py-2 text-right">
                              <p className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300">
                                Saldo Poin
                              </p>
                              <p className="text-xl font-black text-sky-700 dark:text-sky-200">
                                {m.points_balance}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#6E6E73] dark:text-slate-300">
                            <div className="flex flex-wrap gap-1.5">
                              <span className="rounded-full bg-black/[0.05] px-2.5 py-1 dark:bg-white/10">
                                Total Poin: {m.lifetime_points}
                              </span>
                              <span className="rounded-full bg-black/[0.05] px-2.5 py-1 dark:bg-white/10">
                                Order: {memberOrderCount}x
                              </span>
                              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
                                🎟️ {activeVouchersCount} Voucher
                              </span>
                              <span className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-indigo-700 dark:text-indigo-200">
                                📸{" "}
                                {
                                  initialMemberShowcases.filter(
                                    (s) => s.member_id === m.id
                                  ).length
                                }{" "}
                                Karya Member Area
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setInspectMemberId(m.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-3 py-1 text-[11px] font-extrabold text-sky-700 transition-colors hover:bg-sky-500/25 dark:bg-sky-400/20 dark:text-sky-200"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat Dashboard Klien
                            </button>
                          </div>
                        </div>

                        {/* Manual Admin Bonus / Adjust Points */}
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-3.5 dark:border-white/10">
                          <input
                            type="number"
                            value={draft.delta}
                            onChange={(e) =>
                              setPointDeltaDrafts((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, delta: e.target.value },
                              }))
                            }
                            placeholder="+/- Poin"
                            className="w-24 rounded-xl border border-black/10 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
                          />
                          <input
                            type="text"
                            value={draft.desc}
                            onChange={(e) =>
                              setPointDeltaDrafts((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, desc: e.target.value },
                              }))
                            }
                            placeholder="Alasan (mis. Bonus Promo / Giveaway)"
                            className="min-w-[140px] flex-1 rounded-xl border border-black/10 bg-white/90 px-3 py-1.5 text-xs text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                          />
                          <button
                            type="button"
                            disabled={adjustingMemberId === m.id}
                            onClick={() => handleAdjustMemberPoints(m.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#1D1D1F] px-3 py-1.5 text-xs font-bold text-white hover:brightness-125 disabled:opacity-50 dark:bg-sky-500"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Update Poin
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>
        ) : (
          <>
        {/* 3b. DATABASE SEARCH & FILTER BAR */}
        <section className="liquid-glass-card rounded-[28px] p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama klien, @IG, kode order, gunung, kampus, pasangan..."
                className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as "Semua" | PortfolioCategory
                  )
                }
                className="w-full rounded-2xl border border-black/10 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                <option value="Semua">Semua Kategori Momen</option>
                {PORTFOLIO_CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "semua" | OrderStatus)
                }
                className="w-full rounded-2xl border border-black/10 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                <option value="semua">Semua Status</option>
                {ORDER_STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => setOnlyFastTrack((v) => !v)}
                className={cn(
                  "flex w-full items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold transition-all",
                  onlyFastTrack
                    ? "border-amber-400 bg-amber-500 text-white shadow-sm"
                    : "border-black/10 bg-white/90 text-[#1D1D1F] hover:bg-amber-50 dark:border-white/12 dark:bg-[#222224] dark:text-amber-300"
                )}
              >
                <Zap className="h-3.5 w-3.5" />
                Fast Track
              </button>
            </div>
          </div>
        </section>

        {/* 4. CLIENT ORDERS DATABASE LIST */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-white">
              Data Pesanan Klien ({filteredOrders.length})
            </h2>
            {(searchQuery ||
              statusFilter !== "semua" ||
              categoryFilter !== "Semua" ||
              onlyFastTrack) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("semua");
                  setCategoryFilter("Semua");
                  setOnlyFastTrack(false);
                }}
                className="text-xs font-bold hover:underline"
                style={{ color: "var(--accent-color)" }}
              >
                Reset Filter
              </button>
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="liquid-glass-card rounded-[30px] px-6 py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-[#86868B]" />
              <h3 className="mt-3 text-lg font-bold text-[#1D1D1F] dark:text-white">
                {orders.length === 0
                  ? "Belum Ada Order Masuk dari Website"
                  : "Tidak Ada Order yang Cocok dengan Filter"}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#6E6E73] dark:text-slate-400">
                {orders.length === 0
                  ? "Setiap kali klien mengisi Form Order pop-up di website, data lengkap klien (nama, IG/TikTok, detail gunung/wedding/wisuda, konsep, & estimasi total) akan otomatis masuk ke database ini."
                  : "Coba ubah kata kunci pencarian atau reset filter di atas."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const statusMeta = getStatusMeta(order.status);
                const detailEntries = Object.entries(
                  order.moment_details || {}
                );
                const igClean = order.instagram_username.replace(/^@/, "");
                const tiktokClean = (order.tiktok_username || "").replace(
                  /^@/,
                  ""
                );

                return (
                  <article
                    key={order.id}
                    className="liquid-glass-card rounded-[28px] p-5 transition-all sm:p-6"
                  >
                    {/* Row Header: Code, Date, Badges, Status & Delete */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-sky-200/10">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#1D1D1F] px-3 py-1 font-mono text-xs font-bold text-white dark:bg-sky-400/20 dark:text-sky-200">
                          {order.order_code}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-bold",
                            statusMeta.badgeClass
                          )}
                        >
                          {statusMeta.label}
                        </span>
                        {order.use_fast_track && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                            <Zap className="h-3 w-3" />
                            Fast Track
                          </span>
                        )}
                        {order.include_addon && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
                            <Film className="h-3 w-3" />
                            +Add-On Grading
                          </span>
                        )}
                        {order.member_id && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            <Gift className="h-3 w-3" />
                            Member · +{order.points_earned || 0} Poin{" "}
                            {order.points_awarded ? "✓" : "(Pending)"}
                          </span>
                        )}
                        {order.voucher_code && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            <Ticket className="h-3 w-3" />
                            {order.voucher_code}
                          </span>
                        )}
                        <span className="text-xs text-[#86868B] dark:text-slate-400">
                          {formatDateTimeId(order.created_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Ubah status ${order.order_code}`}
                          value={order.status}
                          disabled={savingId === order.id}
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-bold text-[#1D1D1F] outline-none dark:border-sky-200/20 dark:bg-[#222224] dark:text-white"
                        >
                          {ORDER_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order)}
                          title="Hapus order"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 transition-colors hover:bg-rose-500/25 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Row Body: 3-Column Responsive Info Grid */}
                    <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-12">
                      {/* Client Identity */}
                      <div className="space-y-2.5 lg:col-span-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#86868B] dark:text-slate-400">
                          Identitas Klien
                        </p>
                        <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                          {order.client_name}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`https://instagram.com/${igClean}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-pink-500/10 px-3 py-1 text-xs font-bold text-pink-600 hover:bg-pink-500/20 dark:text-pink-300"
                          >
                            <Instagram className="h-3.5 w-3.5" />
                            {order.instagram_username}
                            <ExternalLink className="h-3 w-3 opacity-60" />
                          </a>
                          {tiktokClean && (
                            <a
                              href={`https://tiktok.com/@${tiktokClean}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.06] px-3 py-1 text-xs font-bold text-[#1D1D1F] hover:bg-black/10 dark:bg-white/10 dark:text-slate-200"
                            >
                              <Music2 className="h-3.5 w-3.5" />
                              {order.tiktok_username}
                            </a>
                          )}
                        </div>

                        {normalizeExternalUrl(order.drive_link) && (
                          <a
                            href={normalizeExternalUrl(order.drive_link)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                            Buka Folder Google Drive Foto
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      {/* Moment Category + Dynamic Follow-Up Details */}
                      <div className="space-y-2.5 lg:col-span-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#86868B] dark:text-slate-400">
                          Kategori &amp; Detail Momen
                        </p>
                        <div className="rounded-2xl border border-black/[0.06] bg-white/75 p-3.5 dark:border-sky-200/10 dark:bg-[#222224]/80">
                          <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                            {getCategoryEmoji(order.moment_category)}{" "}
                            {order.moment_category}
                          </p>
                          {detailEntries.length > 0 && (
                            <dl className="mt-2 space-y-1 border-t border-black/[0.05] pt-2 text-xs dark:border-white/10">
                              {detailEntries.map(([label, val]) => (
                                <div
                                  key={label}
                                  className="flex items-start justify-between gap-2"
                                >
                                  <dt className="text-[#86868B] dark:text-slate-400">
                                    {label}:
                                  </dt>
                                  <dd className="text-right font-bold text-[#1D1D1F] dark:text-sky-200">
                                    {val}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}
                          <p className="mt-2 border-t border-black/[0.05] pt-2 text-[11px] text-[#6E6E73] dark:text-slate-300">
                            <span className="font-semibold">Konsep:</span>{" "}
                            {order.design_concept || "-"}
                          </p>
                        </div>

                        {order.notes && (
                          <p className="rounded-xl bg-black/[0.04] px-3 py-2 text-xs text-[#424245] dark:bg-white/[0.05] dark:text-slate-300">
                            <strong>Catatan Klien:</strong> {order.notes}
                          </p>
                        )}
                      </div>

                      {/* Package, Estimate & Internal Admin Notes */}
                      <div className="space-y-3 md:col-span-2 lg:col-span-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#86868B] dark:text-slate-400">
                          Paket &amp; Catatan Admin
                        </p>
                        <div className="flex items-center justify-between rounded-2xl bg-[#1D1D1F] px-4 py-3 text-white dark:border dark:border-sky-400/20 dark:bg-gradient-to-r dark:from-[#162442] dark:to-[#101B33]">
                          <div>
                            <p className="inline-flex items-center gap-1 text-xs font-semibold text-white/75">
                              {order.service_type === "instastory" ? (
                                <Smartphone className="h-3.5 w-3.5 text-pink-400" />
                              ) : (
                                <Layers className="h-3.5 w-3.5 text-sky-400" />
                              )}
                              {order.service_type === "instastory"
                                ? `Instastory · ${order.quantity} Story`
                                : `Feed Carousel · ${order.quantity} Slide`}
                            </p>
                            <p className="text-lg font-black">
                              {formatRupiah(order.estimated_total)}
                            </p>
                          </div>
                          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                            Tanpa DP
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(order)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 active:scale-[0.98]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>
                            {order.invoice_number
                              ? `Invoice ${order.invoice_number} · Kirim WA`
                              : "Terbitkan Invoice & Kirim WA"}
                          </span>
                        </button>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={noteDrafts[order.id] ?? ""}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Tambah catatan internal admin (mis. antrean #3, sudah WA)..."
                            className="flex-1 rounded-xl border border-black/10 bg-white/90 px-3 py-2 text-xs text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                          />
                          <button
                            type="button"
                            disabled={savingId === order.id}
                            onClick={() => handleSaveAdminNote(order.id)}
                            title="Simpan catatan internal"
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1D1D1F] px-3 py-2 text-xs font-bold text-white transition-all hover:brightness-125 disabled:opacity-50 dark:bg-sky-500"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Simpan
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
          </>
        )}
      </main>

      {/* Admin Client Dashboard Inspector Modal */}
      <AdminClientDashboardModal
        member={inspectedClient?.member || null}
        rank={inspectedClient?.rank || 1}
        totalMembers={rankedMembers.length}
        orders={
          inspectedClient
            ? orders.filter((o) => o.member_id === inspectedClient.member.id)
            : []
        }
        showcases={
          inspectedClient
            ? initialMemberShowcases.filter(
                (s) => s.member_id === inspectedClient.member.id
              )
            : []
        }
        transactions={
          inspectedClient
            ? initialPointTransactions.filter(
                (t) => t.member_id === inspectedClient.member.id
              )
            : []
        }
        onClose={() => setInspectMemberId(null)}
      />

      {/* Admin Manual WhatsApp Order Modal */}
      <AdminManualOrderModal
        isOpen={manualOrderOpen}
        settings={settings}
        members={members}
        onClose={() => setManualOrderOpen(false)}
        onCreated={(created) => {
          setOrders((prev) => [created, ...prev]);
          if (
            created.member_id &&
            created.points_awarded &&
            (created.points_earned || 0) > 0
          ) {
            const pts = created.points_earned || 0;
            setMembers((prev) =>
              prev.map((m) =>
                m.id === created.member_id
                  ? {
                      ...m,
                      points_balance: m.points_balance + pts,
                      lifetime_points: (m.lifetime_points || 0) + pts,
                    }
                  : m
              )
            );
          }
          setManualOrderOpen(false);
          setActiveView("orders");
          showToast(
            `Pesanan ${created.order_code} (${created.client_name}) berhasil dicatat.`
          );
          router.refresh();
        }}
      />

      {/* Official Studio Invoice Generator & Direct WhatsApp Modal */}
      <AdminInvoiceModal
        order={invoiceOrder}
        linkedMember={
          invoiceOrder?.member_id
            ? members.find((m) => m.id === invoiceOrder.member_id) || null
            : null
        }
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
        onUpdated={(updated) => {
          setOrders((prev) =>
            prev.map((o) => (o.id === updated.id ? updated : o))
          );
          setInvoiceOrder(updated);
          showToast(`Invoice ${updated.invoice_number} tersimpan.`);
          router.refresh();
        }}
      />
    </div>
  );
}
