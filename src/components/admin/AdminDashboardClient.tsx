"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Plus,
  Layers,
  Settings,
  MessageSquareQuote,
  LogOut,
  ExternalLink,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Check,
  Palette,
  Loader2,
  Sparkles,
  Star,
  Database,
  Trophy,
  Users,
  Search,
  Clock,
  BarChart3,
  RefreshCw,
  Monitor,
  Smartphone,
  Tablet,
  Play,
  FolderKanban,
  FileText,
  LayoutDashboard,
  Wallet,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  ImagePlus,
} from "lucide-react";
import {
  ACCENT_PRESETS,
  ClientOrder,
  DARK_NEON_PRESETS,
  MemberPublic,
  MemberShowcasePost,
  PointTransaction,
  Portfolio,
  SiteSettings,
  Testimonial,
  VisitorAnalyticsSummary,
} from "@/types/database";
import { getMemberTier } from "@/lib/loyalty";
import { PortfolioFormModal } from "@/components/admin/PortfolioFormModal";
import { AdminClientDashboardModal } from "@/components/admin/AdminClientDashboardModal";
import { AdminProductionTimeline } from "@/components/admin/AdminProductionTimeline";
import { AdminInvoiceModal } from "@/components/admin/AdminInvoiceModal";
import { AdminManualOrderModal } from "@/components/admin/AdminManualOrderModal";
import { AdminFinancialAnalytics } from "@/components/admin/AdminFinancialAnalytics";
import { AdminClientDatabase } from "@/components/admin/AdminClientDatabase";
import { AdminProjectsDatabase } from "@/components/admin/AdminProjectsDatabase";
import { AdminInvoiceDatabase } from "@/components/admin/AdminInvoiceDatabase";
import { AdminOverviewRingkasan } from "@/components/admin/AdminOverviewRingkasan";
import { AdminPwaInstallBanner } from "@/components/admin/AdminPwaInstallBanner";
import { AdminSupabaseStatusCard } from "@/components/admin/AdminSupabaseStatusCard";
import { AdminNotificationStatusCard } from "@/components/admin/AdminNotificationStatusCard";
import { AdminOrderNotifier } from "@/components/admin/AdminOrderNotifier";
import {
  ThemeModeToggle,
  useSiteSettings,
} from "@/components/providers/SiteThemeProvider";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { cn, formatDateId, formatRupiah } from "@/lib/utils";

interface AdminDashboardClientProps {
  initialPortfolios: Portfolio[];
  initialSettings: SiteSettings;
  initialTestimonials: Testimonial[];
  initialOrders?: ClientOrder[];
  initialMembers?: MemberPublic[];
  initialPointTransactions?: PointTransaction[];
  initialMemberShowcases?: MemberShowcasePost[];
  initialAnalytics?: VisitorAnalyticsSummary;
  totalOrdersCount?: number;
  newOrdersCount?: number;
  adminEmail?: string;
  storageMode?: "supabase" | "redis" | "local" | "vercel_ephemeral";
}

type AdminTab =
  | "ringkasan"
  | "projects"
  | "invoices"
  | "finance"
  | "clients"
  | "portfolios"
  | "settings"
  | "testimonials";

export function AdminDashboardClient({
  initialPortfolios,
  initialSettings,
  initialTestimonials,
  initialOrders = [],
  initialMembers = [],
  initialPointTransactions = [],
  initialMemberShowcases = [],
  initialAnalytics,
  totalOrdersCount = 0,
  newOrdersCount = 0,
  adminEmail,
  storageMode = "local",
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { setSettings: setGlobalSettings } = useSiteSettings();

  const [activeTab, setActiveTab] = useState<AdminTab>("ringkasan");
  const [sidebarClock, setSidebarClock] = useState<Date>(() => new Date());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  React.useEffect(() => {
    try {
      if (window.localStorage.getItem("alamda_admin_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "alamda_admin_sidebar_collapsed",
          next ? "1" : "0"
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  React.useEffect(() => {
    const id = window.setInterval(() => setSidebarClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const [portfolios, setPortfolios] = useState<Portfolio[]>(initialPortfolios);
  const [orders, setOrders] = useState<ClientOrder[]>(initialOrders);
  const [members, setMembers] = useState<MemberPublic[]>(initialMembers);
  const [settingsForm, setSettingsForm] =
    useState<SiteSettings>(initialSettings);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(initialTestimonials);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(
    null
  );
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<ClientOrder | null>(null);
  const [analytics, setAnalytics] = useState<VisitorAnalyticsSummary>(
    initialAnalytics || {
      totalVisits: 0,
      uniqueVisitors: 0,
      todayVisits: 0,
      last7DaysVisits: 0,
      last7DaysChart: [],
      topPages: [],
      deviceSplit: { mobile: 0, tablet: 0, desktop: 0 },
    }
  );
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string>("");
  const [clientSearch, setClientSearch] = useState("");
  const [inspectMemberId, setInspectMemberId] = useState<string | null>(null);
  const colorSaveTimerRef = React.useRef<number | null>(null);

  const rankedMembers = React.useMemo(() => {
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

  // Quick Add Testimonial Form state
  const [newTestiName, setNewTestiName] = useState("");
  const [newTestiHandle, setNewTestiHandle] = useState("");
  const [newTestiRole, setNewTestiRole] = useState("");
  const [newTestiContent, setNewTestiContent] = useState("");
  const [newTestiReply, setNewTestiReply] = useState("");
  const [addingTesti, setAddingTesti] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const handleRefreshAnalytics = async () => {
    setRefreshingAnalytics(true);
    try {
      const res = await fetch("/api/analytics/visit", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as VisitorAnalyticsSummary;
        setAnalytics(fresh);
        showToast("Statistik kunjungan website diperbarui.");
      }
    } finally {
      setRefreshingAnalytics(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const handlePortfolioSaved = (saved: Portfolio, isEdit: boolean) => {
    const next = isEdit
      ? portfolios.map((p) => (p.id === saved.id ? saved : p))
      : [saved, ...portfolios];

    setPortfolios(next);
    setModalOpen(false);
    setEditingPortfolio(null);
    showToast(
      saved.status === "published"
        ? "Portfolio berhasil di-Publish dan langsung tampil di Home."
        : "Portfolio berhasil disimpan sebagai Draft."
    );
    router.refresh();
  };

  const handleToggleHero = async (item: Portfolio) => {
    const nextHero = !item.is_featured_hero;
    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_featured_hero: nextHero }),
    });
    if (!res.ok) {
      showToast("Gagal mengubah status Hero.");
      return;
    }
    setPortfolios((prev) =>
      prev.map((p) =>
        p.id === item.id ? { ...p, is_featured_hero: nextHero } : p
      )
    );
    showToast(
      nextHero
        ? `"${item.title}" ditambahkan ke Sorotan Showcase Utama.`
        : `"${item.title}" dihapus dari Sorotan Showcase Utama.`
    );
    router.refresh();
  };

  const handleToggleAutoPlay = async (item: Portfolio) => {
    const nextAutoplay = !item.is_featured_autoplay;
    const currentAutoplayCount = portfolios.filter(
      (p) => p.is_featured_autoplay
    ).length;

    if (nextAutoplay && currentAutoplayCount >= 3) {
      showToast(
        "Maksimal 3 portfolio untuk Sorotan Auto-Play. Nonaktifkan 1 karya dulu untuk mengganti."
      );
      return;
    }

    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_featured_autoplay: nextAutoplay }),
    });
    if (!res.ok) {
      showToast("Gagal mengubah status Sorotan Auto-Play.");
      return;
    }
    setPortfolios((prev) =>
      prev.map((p) =>
        p.id === item.id ? { ...p, is_featured_autoplay: nextAutoplay } : p
      )
    );
    showToast(
      nextAutoplay
        ? `"${item.title}" ditampilkan di Sorotan Auto-Play 3 Karya.`
        : `"${item.title}" dihapus dari Sorotan Auto-Play 3 Karya.`
    );
    router.refresh();
  };

  const handleResetAutoPlay = async () => {
    const activeItems = portfolios.filter((p) => p.is_featured_autoplay);
    if (activeItems.length === 0) return;

    await Promise.all(
      activeItems.map((item) =>
        fetch(`/api/portfolios/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_featured_autoplay: false }),
        })
      )
    );
    setPortfolios((prev) =>
      prev.map((p) =>
        p.is_featured_autoplay ? { ...p, is_featured_autoplay: false } : p
      )
    );
    showToast("Sorotan Auto-Play dikembalikan ke pilihan otomatis.");
    router.refresh();
  };

  const handleToggleStatus = async (item: Portfolio) => {
    const nextStatus = item.status === "published" ? "draft" : "published";

    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });

    if (!res.ok) {
      showToast("Gagal mengubah status portfolio.");
      return;
    }

    setPortfolios((prev) =>
      prev.map((p) =>
        p.id === item.id
          ? { ...p, status: nextStatus as "published" | "draft" }
          : p
      )
    );
    showToast(
      nextStatus === "published"
        ? `"${item.title}" sekarang tayang di Home.`
        : `"${item.title}" dipindahkan ke Draft.`
    );
    router.refresh();
  };

  const handleDeletePortfolio = async (item: Portfolio) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus portfolio "${item.title}"? Tindakan ini tidak bisa dibatalkan.`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/portfolios/${item.id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      showToast("Gagal menghapus portfolio.");
      return;
    }

    setPortfolios((prev) => prev.filter((p) => p.id !== item.id));
    showToast(`Portfolio "${item.title}" berhasil dihapus.`);
    router.refresh();
  };

  const persistQuickThemePatch = (
    patch: Partial<SiteSettings>,
    toastLabel: string,
    debounceMs = 0
  ) => {
    const next = { ...settingsForm, ...patch };
    setSettingsForm(next);
    setGlobalSettings(next);

    const runSave = async () => {
      try {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const saved = (await res.json()) as SiteSettings;
          setGlobalSettings(saved);
          showToast(toastLabel);
        }
      } catch {
        // Ignore transient network errors; full save button remains available
      }
    };

    if (colorSaveTimerRef.current) {
      window.clearTimeout(colorSaveTimerRef.current);
      colorSaveTimerRef.current = null;
    }

    if (debounceMs > 0) {
      colorSaveTimerRef.current = window.setTimeout(runSave, debounceMs);
    } else {
      void runSave();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsForm),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || "Gagal menyimpan pengaturan.");
      }

      const saved = (await res.json()) as SiteSettings;
      setSettingsForm(saved);
      setGlobalSettings(saved);
      showToast("Pengaturan Harga, WhatsApp, Profil & Tema diterapkan ke semua halaman.");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestiName.trim() || !newTestiContent.trim()) return;
    setAddingTesti(true);

    try {
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: newTestiName.trim(),
          client_handle: newTestiHandle.trim() || null,
          role_or_category: newTestiRole.trim() || "Client ALAMDA CREACTIVE STUDIO",
          content: newTestiContent.trim(),
          chat_reply: newTestiReply.trim() || null,
          rating: 5,
        }),
      });
      const created = (await res.json()) as Testimonial & { error?: string };
      if (!res.ok) {
        throw new Error(created.error || "Gagal menambah testimoni.");
      }

      setTestimonials((prev) => [created, ...prev]);
      setNewTestiName("");
      setNewTestiHandle("");
      setNewTestiRole("");
      setNewTestiContent("");
      setNewTestiReply("");
      showToast("Testimoni baru berhasil ditambahkan.");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menambah testimoni."
      );
    } finally {
      setAddingTesti(false);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!window.confirm("Hapus testimoni ini?")) return;
    const res = await fetch(`/api/testimonials/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Gagal menghapus testimoni.");
      return;
    }
    setTestimonials((prev) => prev.filter((t) => t.id !== id));
    showToast("Testimoni dihapus.");
    router.refresh();
  };

  const publishedCount = portfolios.filter(
    (p) => p.status === "published"
  ).length;
  const draftCount = portfolios.filter((p) => p.status === "draft").length;
  const heroCount = portfolios.filter((p) => p.is_featured_hero).length;

  const existingClients = React.useMemo(() => {
    const map = new Map<
      string,
      { key: string; name: string; whatsapp: string; instagram: string; tiktok: string }
    >();
    for (const o of orders) {
      if (o.status === "dibatalkan") continue;
      const name = (o.client_name || "").trim();
      if (!name) continue;
      const wa = (o.client_whatsapp || "").trim();
      const ig = (o.instagram_username || "").trim();
      const tt = (o.tiktok_username || "").trim();
      const key =
        wa.replace(/\D/g, "").slice(-10) ||
        ig.toLowerCase() ||
        name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, name, whatsapp: wa, instagram: ig, tiktok: tt });
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const activeProjectsCount = orders.filter(
    (o) => o.status !== "selesai" && o.status !== "dibatalkan"
  ).length;
  const unpaidInvoicesCount = orders.filter(
    (o) =>
      o.status !== "dibatalkan" &&
      o.payment_status !== "lunas" &&
      o.status !== "selesai"
  ).length;

  const sidebarNavItems = [
    { id: "ringkasan" as const, label: "Ringkasan", icon: LayoutDashboard, badge: null },
    { id: "projects" as const, label: "Proyek", icon: FolderKanban, badge: activeProjectsCount },
    { id: "invoices" as const, label: "Invoice", icon: FileText, badge: unpaidInvoicesCount },
    { id: "finance" as const, label: "Keuangan", icon: Wallet, badge: null },
    { id: "clients" as const, label: "Klien", icon: Users, badge: existingClients.length },
    { id: "portfolios" as const, label: "Portofolio", icon: Layers, badge: portfolios.length },
    { id: "settings" as const, label: "Pengaturan", icon: Settings, badge: null },
    { id: "testimonials" as const, label: "Testimoni", icon: MessageSquareQuote, badge: testimonials.length },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] dark:bg-[#141416] dark:text-[#F5F5F7] lg:flex">
      {/* Persistent Desktop Left Sidebar (Compact 1-Screen Fit, Liquid Orb & Sticky) */}
      <aside
        className={cn(
          "no-scrollbar hidden shrink-0 flex-col justify-between border-r border-black/[0.07] bg-white/90 py-3 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-white/[0.08] dark:bg-[#18181C]/95 lg:sticky lg:top-0 lg:flex lg:h-screen lg:self-start lg:overflow-y-auto",
          sidebarCollapsed ? "w-[74px] px-2" : "w-[244px] px-3.5"
        )}
      >
        <div className="space-y-3">
          {/* Studio Identity + Minimize Toggle */}
          <div
            className={cn(
              "flex items-center",
              sidebarCollapsed
                ? "flex-col gap-2"
                : "justify-between gap-2 px-0.5"
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo/daofeed-avatar.webp"
                alt="Logo ALAMDA CREACTIVE STUDIO"
                className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/15"
              />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-bold leading-tight text-[#1D1D1F] dark:text-white">
                    {settingsForm.brand_name || "ALAMDA CREACTIVE STUDIO"}
                  </p>
                  <p className="truncate text-[10px] text-[#6E6E73] dark:text-zinc-400">
                    {storageMode === "supabase"
                      ? "Supabase Cloud"
                      : storageMode === "redis"
                      ? "Upstash Cloud"
                      : "Feed & Instastory"}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={
                sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"
              }
              title={sidebarCollapsed ? "Perluas sidebar" : "Kecilkan sidebar"}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/[0.08] bg-[#F5F5F7] text-[#6E6E73] transition-all duration-200 hover:bg-black/[0.07] hover:text-[#1D1D1F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60 dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftClose className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Compact Primary Actions: + Proyek & + Portofolio (Side-by-side when expanded) */}
          <div
            className={cn(
              sidebarCollapsed
                ? "flex flex-col items-center gap-1.5"
                : "grid grid-cols-2 gap-1.5"
            )}
          >
            <button
              type="button"
              onClick={() => setManualOrderOpen(true)}
              title="Tambah Proyek"
              aria-label="Tambah Proyek"
              className={cn(
                "liquid-glass-btn-primary flex cursor-pointer items-center justify-center gap-1 text-[11px] font-semibold text-white transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60",
                sidebarCollapsed
                  ? "h-9 w-9 rounded-xl p-0"
                  : "w-full rounded-xl py-2"
              )}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
              {!sidebarCollapsed && <span>Proyek</span>}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingPortfolio(null);
                setModalOpen(true);
              }}
              title="Tambah Portofolio"
              aria-label="Tambah Portofolio"
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1 border border-black/[0.08] bg-[#F5F5F7] text-[11px] font-semibold text-[#1D1D1F] transition-all duration-200 hover:bg-black/[0.07] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60 dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-zinc-100 dark:hover:bg-white/10",
                sidebarCollapsed
                  ? "h-9 w-9 rounded-xl p-0"
                  : "w-full rounded-xl py-2"
              )}
            >
              <ImagePlus className="h-3.5 w-3.5 shrink-0" />
              {!sidebarCollapsed && <span>Portofolio</span>}
            </button>
          </div>

          {/* Workspace Nav with Liquid Floating Orb Animation (Fits 1 screen cleanly) */}
          <div>
            {!sidebarCollapsed && (
              <p className="mb-1 px-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#86868B] dark:text-zinc-500">
                Workspace
              </p>
            )}
            <nav
              aria-label="Menu workspace admin"
              className={cn(
                "space-y-0.5",
                sidebarCollapsed && "flex flex-col items-center gap-0.5"
              )}
            >
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex cursor-pointer items-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60",
                      sidebarCollapsed
                        ? "h-9 w-9 justify-center rounded-full"
                        : "h-9 w-full justify-between rounded-xl px-2 text-[12px] font-medium",
                      active
                        ? "font-semibold text-[#1D1D1F] dark:text-white"
                        : "text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                    )}
                  >
                    {/* Expanded Active Pill Backdrop */}
                    {active && !sidebarCollapsed && (
                      <motion.span
                        layoutId="admin-sidebar-active-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                          mass: 0.72,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-xl border border-black/[0.07] bg-black/[0.045] dark:border-white/[0.09] dark:bg-white/[0.07]"
                      />
                    )}

                    {/* Collapsed Floating Liquid Orb */}
                    {active && sidebarCollapsed && (
                      <motion.span
                        layoutId="admin-sidebar-liquid-orb"
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 26,
                          mass: 0.7,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-full"
                        style={{
                          background:
                            "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.34), transparent 55%), var(--accent-color)",
                          boxShadow:
                            "0 6px 16px -4px var(--neon-glow-showcase), inset 0 1px 1px rgba(255,255,255,0.45)",
                        }}
                      />
                    )}

                    <span className="relative z-10 flex items-center gap-2">
                      {sidebarCollapsed ? (
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-transform duration-200",
                            active
                              ? "scale-105 text-white"
                              : "group-hover:scale-105"
                          )}
                          strokeWidth={active ? 2.2 : 1.9}
                        />
                      ) : (
                        <>
                          <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
                            {active && (
                              <motion.span
                                layoutId="admin-sidebar-liquid-orb"
                                transition={{
                                  type: "spring",
                                  stiffness: 360,
                                  damping: 26,
                                  mass: 0.7,
                                }}
                                className="pointer-events-none absolute inset-0 rounded-full"
                                style={{
                                  background:
                                    "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.32), transparent 55%), var(--accent-color)",
                                  boxShadow:
                                    "0 4px 12px -3px var(--neon-glow-showcase), inset 0 1px 1px rgba(255,255,255,0.4)",
                                }}
                              />
                            )}
                            <Icon
                              className={cn(
                                "relative z-10 h-3.5 w-3.5 shrink-0 transition-colors",
                                active ? "text-white" : ""
                              )}
                              strokeWidth={active ? 2.2 : 1.9}
                            />
                          </span>
                          <span>{item.label}</span>
                        </>
                      )}
                    </span>

                    {!sidebarCollapsed &&
                      typeof item.badge === "number" &&
                      item.badge > 0 && (
                        <span
                          className={cn(
                            "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                            active
                              ? "bg-black/[0.08] text-[#1D1D1F] dark:bg-white/15 dark:text-white"
                              : "bg-black/[0.05] text-[#6E6E73] dark:bg-white/[0.08] dark:text-zinc-300"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}

                    {sidebarCollapsed &&
                      typeof item.badge === "number" &&
                      item.badge > 0 && (
                        <span
                          className={cn(
                            "pointer-events-none absolute right-1 top-1 z-20 h-1.5 w-1.5 rounded-full ring-2",
                            active
                              ? "bg-white ring-[var(--accent-color)]"
                              : "ring-white dark:ring-[#18181C]"
                          )}
                          style={
                            !active
                              ? { backgroundColor: "var(--accent-color)" }
                              : undefined
                          }
                        />
                      )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Compact Bottom Dock: Single-Row Clock, Aligned Theme Switch, Home & Kunci */}
        <div
          className={cn(
            "mt-2 space-y-2 border-t border-black/[0.07] pt-2.5 dark:border-white/[0.08]",
            sidebarCollapsed && "flex flex-col items-center"
          )}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F5F5F7] px-3 py-1.5 dark:border-white/[0.07] dark:bg-[#141416]">
              <p className="font-mono text-xs font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                {sidebarClock.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: false,
                })}
              </p>
              <p className="text-[10px] text-[#6E6E73] dark:text-zinc-400">
                {sidebarClock.toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
              </p>
            </div>
          )}

          {/* Theme Switch: exact 100% column width when expanded, neat vertical pill when minimized */}
          <div className="flex w-full items-center justify-center">
            <ThemeModeToggle
              vertical={sidebarCollapsed}
              fullWidth={!sidebarCollapsed}
            />
          </div>

          <div
            className={cn(
              "grid w-full gap-1.5",
              sidebarCollapsed ? "grid-cols-1 place-items-center" : "grid-cols-2"
            )}
          >
            <Link
              href="/"
              title="Ke Home"
              aria-label="Ke Home"
              className={cn(
                "flex items-center justify-center gap-1 border border-black/[0.08] bg-[#F5F5F7] text-[11px] font-semibold text-[#1D1D1F] transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60 dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-zinc-200 dark:hover:bg-white/10",
                sidebarCollapsed
                  ? "h-8 w-8 rounded-xl"
                  : "rounded-xl py-1.5"
              )}
            >
              <Home className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span>Home</span>}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Kunci Studio"
              aria-label="Kunci Studio"
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1 border border-rose-500/20 bg-rose-500/10 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/50 dark:text-rose-300",
                sidebarCollapsed
                  ? "h-8 w-8 rounded-xl"
                  : "rounded-xl py-1.5"
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span>Kunci</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
        {/* Compact Mobile-Only Top Header */}
        <header className="liquid-glass-nav sticky top-0 z-30 lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo/daofeed-avatar.webp"
                alt="Logo Studio"
                className="h-8 w-8 rounded-lg object-cover ring-1 ring-black/10 dark:ring-white/15"
              />
              <span className="truncate text-sm font-bold text-[#1D1D1F] dark:text-white">
                Studio Admin
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <ThemeModeToggle compact />
              <Link
                href="/"
                aria-label="Ke Home"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-[#1D1D1F] dark:border-white/10 dark:bg-[#222224] dark:text-zinc-200"
              >
                <Home className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Floating Toast Notification */}
        {toast && (
          <div className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-2xl bg-[#1D1D1F] px-5 py-3.5 text-xs font-semibold text-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#1C1C20] lg:bottom-5 lg:right-5 lg:text-sm">
            <Check className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
          <AdminPwaInstallBanner />
          {storageMode === "vercel_ephemeral" && (
            <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-semibold">
                Database Cloud Belum Terhubung (Supabase / Upstash Redis)
              </p>
              <p className="mt-0.5 opacity-85">
                Perubahan di server Vercel ini bersifat sementara sampai Supabase atau Upstash Redis terhubung di Environment Variables.
              </p>
            </div>
          )}

          {/* Mobile Quick Pills for extra tabs (Klien, Portofolio, Testimoni) */}
          <div className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {[
              { id: "clients" as const, label: `Klien (${existingClients.length})` },
              { id: "portfolios" as const, label: `Portofolio (${portfolios.length})` },
              { id: "testimonials" as const, label: `Testimoni (${testimonials.length})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveTab(pill.id)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === pill.id
                    ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                    : "border border-black/10 bg-white text-[#6E6E73] dark:border-white/10 dark:bg-[#222224] dark:text-zinc-300"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {false && (
            <div className="hidden">
        {/* Top Action Hero Banner */}
        <SpatialCard3D
          intensity="subtle"
          className="liquid-glass-card flex flex-col items-start justify-between gap-4 rounded-[26px] p-6 sm:flex-row sm:items-center sm:p-7"
        >
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              Dashboard Studio
            </h2>
            <p className="mt-1 text-sm text-[#6E6E73] dark:text-zinc-400">
              Total <strong className="font-semibold tabular-nums text-[#1D1D1F] dark:text-white">{portfolios.length}</strong> portfolio (
              <span className="tabular-nums text-emerald-600 dark:text-emerald-400">{publishedCount} Published</span>
              , <span className="tabular-nums text-amber-600 dark:text-amber-400">{draftCount} Draft</span>
              , <span className="tabular-nums text-sky-600 dark:text-sky-400">{heroCount} di Highlight</span>)
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={() => setManualOrderOpen(true)}
              className="liquid-glass-pill inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-3 text-sm font-semibold text-[#1D1D1F] dark:text-white sm:w-auto"
            >
              <Plus className="h-4 w-4 text-emerald-500" />
              <span>Tambah Pesanan</span>
            </button>
            <Link
              href="/admin/orders"
              className="liquid-glass-pill inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#1D1D1F] dark:text-white sm:w-auto"
            >
              <Database className="h-4 w-4 text-sky-500" />
              <span>Database Klien ({totalOrdersCount})</span>
              {newOrdersCount > 0 && (
                <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white">
                  {newOrdersCount} Baru
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => {
                setEditingPortfolio(null);
                setModalOpen(true);
              }}
              className="liquid-glass-btn-primary inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Tambah Portfolio Baru
            </button>
          </div>
        </SpatialCard3D>

        {/* Website Visitor Analytics Summary Panel */}
        <section className="liquid-glass-card mt-5 rounded-[26px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-2xl text-white"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white sm:text-base">
                  Statistik Kunjungan Website
                </h3>
                <p className="text-[11px] text-[#6E6E73] dark:text-zinc-400">
                  Pantau seberapa sering halaman publik website dikunjungi secara
                  otomatis.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefreshAnalytics}
              disabled={refreshingAnalytics}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#FBFBFD] px-3.5 py-1.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-black/5 disabled:opacity-60 dark:border-white/10 dark:bg-[#1C1C1C] dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  refreshingAnalytics && "animate-spin"
                )}
              />
              <span>Perbarui</span>
            </button>
          </div>

          {/* 4 Visitor KPI Cards */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
                Hari Ini
              </p>
              <p className="mt-1 text-2xl font-black text-[#1D1D1F] dark:text-white">
                {analytics.todayVisits}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
                7 Hari Terakhir
              </p>
              <p className="mt-1 text-2xl font-black text-[#1D1D1F] dark:text-white">
                {analytics.last7DaysVisits}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
                Total Kunjungan
              </p>
              <p className="mt-1 text-2xl font-black text-[#1D1D1F] dark:text-white">
                {analytics.totalVisits}
              </p>
            </div>
            <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
              <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
                Pengunjung Unik
              </p>
              <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {analytics.uniqueVisitors}
              </p>
            </div>
          </div>

          {/* 7-Day Trend Chart + Top Pages & Device Split */}
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-4 dark:border-white/[0.08] dark:bg-[#1C1C1C] lg:col-span-7">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E73] dark:text-zinc-400">
                Tren Kunjungan 7 Hari Terakhir
              </p>
              <div className="mt-4 flex h-28 items-end justify-between gap-2">
                {(() => {
                  const maxVal = Math.max(
                    1,
                    ...analytics.last7DaysChart.map((d) => d.visits)
                  );
                  return analytics.last7DaysChart.map((day) => {
                    const pct = Math.max(
                      day.visits > 0 ? 14 : 5,
                      Math.round((day.visits / maxVal) * 100)
                    );
                    return (
                      <div
                        key={day.date}
                        className="flex flex-1 flex-col items-center gap-1.5"
                      >
                        <span className="text-[10px] font-bold text-[#1D1D1F] dark:text-zinc-200">
                          {day.visits}
                        </span>
                        <div className="flex h-16 w-full items-end justify-center">
                          <div
                            className="w-full max-w-[34px] rounded-t-lg transition-all duration-500"
                            style={{
                              height: `${pct}%`,
                              backgroundColor:
                                day.visits > 0
                                  ? "var(--accent-color)"
                                  : "rgba(148, 163, 184, 0.22)",
                            }}
                          />
                        </div>
                        <span className="truncate text-[10px] font-medium text-[#6E6E73] dark:text-zinc-400">
                          {day.label}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-4 dark:border-white/[0.08] dark:bg-[#1C1C1C] lg:col-span-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E6E73] dark:text-zinc-400">
                  Halaman Paling Sering Dikunjungi
                </p>
                {analytics.topPages.length === 0 ? (
                  <p className="mt-2 text-xs text-[#86868B] dark:text-zinc-500">
                    Belum ada kunjungan tercatat. Buka halaman utama website
                    untuk mulai merekam.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-1.5 text-xs">
                    {analytics.topPages.slice(0, 4).map((p) => (
                      <li
                        key={p.path}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-semibold text-[#1D1D1F] dark:text-zinc-200">
                          {p.label}
                        </span>
                        <span className="shrink-0 rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#424245] dark:bg-white/10 dark:text-zinc-300">
                          {p.visits}x
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-3 text-[11px] font-semibold text-[#6E6E73] dark:border-white/10 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1D1D1F] shadow-sm dark:bg-[#242426] dark:text-zinc-200">
                  <Smartphone className="h-3 w-3" />
                  Mobile: {analytics.deviceSplit.mobile}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1D1D1F] shadow-sm dark:bg-[#242426] dark:text-zinc-200">
                  <Tablet className="h-3 w-3" />
                  Tablet: {analytics.deviceSplit.tablet}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1D1D1F] shadow-sm dark:bg-[#242426] dark:text-zinc-200">
                  <Monitor className="h-3 w-3" />
                  PC: {analytics.deviceSplit.desktop}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Top Ranked Clients Spotlight (Nama & Peringkat langsung terlihat di Dashboard Admin) */}
        {rankedMembers.length > 0 && (
          <section className="mt-5 rounded-[30px] border border-black/[0.06] bg-white p-5 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Peringkat Member Tersering ({rankedMembers.length} Member)</span>
                </div>
                <h3 className="mt-1.5 text-base font-extrabold text-[#1D1D1F] dark:text-white sm:text-lg">
                  Dashboard Klien Teratas · Nama, Peringkat &amp; Aktivitas
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("clients")}
                  className="rounded-full bg-black/[0.05] px-3.5 py-2 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-black/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                >
                  Lihat Semua Member
                </button>
                <Link
                  href="/admin/orders"
                  className="rounded-full bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-500/25 dark:bg-sky-400/20 dark:text-sky-200"
                >
                  Kelola Order &amp; Poin →
                </Link>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {rankedMembers.slice(0, 5).map((entry) => {
                const tier = getMemberTier(entry.member.lifetime_points || 0);
                const medal = `#${entry.rank}`;
                return (
                  <button
                    key={entry.member.id}
                    type="button"
                    onClick={() => setInspectMemberId(entry.member.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-sky-500/40 hover:shadow-md dark:border-white/10 dark:bg-[#1B1B20] dark:hover:border-sky-400/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                          {medal}
                        </span>
                        <span className="text-[10px] font-bold text-sky-600 dark:text-sky-300">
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
                          <p className="truncate text-[10px] text-[#6E6E73] dark:text-zinc-400">
                            {entry.member.instagram_username || entry.member.member_code}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2 text-[10px] font-bold dark:border-white/10">
                      <span className="text-[#6E6E73] dark:text-zinc-300">
                        {tier.emoji} {entry.member.points_balance} Poin
                      </span>
                      <span className="text-sky-600 group-hover:underline dark:text-sky-300">
                        Buka →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
            </div>
          )}

        {/* TAB 0: RINGKASAN STUDIO */}
        {activeTab === "ringkasan" && (
          <AdminOverviewRingkasan
            orders={orders}
            portfolios={portfolios}
            brandName={settingsForm.brand_name || "ALAMDA CREACTIVE STUDIO"}
            onOpenNewOrder={() => setManualOrderOpen(true)}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenInvoice={(order) => setInvoiceOrder(order)}
          />
        )}

        {/* TAB 1: KEUANGAN & ANALITIK PERFORMA */}
        {activeTab === "finance" && (
          <AdminFinancialAnalytics
            orders={orders}
            onOpenNewOrder={() => setManualOrderOpen(true)}
          />
        )}

        {/* TAB 2: DATABASE PROYEK (AKTIF & ARSIP) */}
        {activeTab === "projects" && (
          <div className="mt-6">
            <AdminProjectsDatabase
              orders={orders}
              onOrderUpdated={(updated) => {
                setOrders((prev) =>
                  prev.map((o) => (o.id === updated.id ? updated : o))
                );
                showToast(`Proyek ${updated.order_code} diperbarui.`);
                router.refresh();
              }}
              onOrderDeleted={(id) => {
                setOrders((prev) => prev.filter((o) => o.id !== id));
                showToast("Proyek dihapus.");
                router.refresh();
              }}
              onOpenNewOrder={() => setManualOrderOpen(true)}
              onOpenInvoice={(order) => setInvoiceOrder(order)}
            />
            {false && (
              <AdminProductionTimeline
                orders={orders}
                onOrderUpdated={() => {}}
                onOpenInvoice={() => {}}
                onOpenAddOrder={() => {}}
              />
            )}
          </div>
        )}

        {/* TAB 3: DATABASE INVOICE */}
        {activeTab === "invoices" && (
          <div className="mt-6">
            <AdminInvoiceDatabase
              orders={orders}
              onOrderUpdated={(updated) => {
                setOrders((prev) =>
                  prev.map((o) => (o.id === updated.id ? updated : o))
                );
                showToast(`Status invoice ${updated.order_code} diperbarui.`);
                router.refresh();
              }}
              onOpenInvoice={(order) => setInvoiceOrder(order)}
              onOpenNewOrder={() => setManualOrderOpen(true)}
              onNavigateFinance={() => setActiveTab("finance")}
            />
          </div>
        )}

        {/* TAB 2: DATABASE KLIEN (TERISI OTOMATIS DARI FORM ORDER) */}
        {activeTab === "clients" && (
          <div className="mt-6 space-y-6">
            <AdminClientDatabase
              orders={orders}
              onOpenNewOrder={() => setManualOrderOpen(true)}
              onOpenInvoice={(order) => setInvoiceOrder(order)}
            />

            {false && (
              <div className="hidden">
                <input
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {false && (
          <div className="hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-black/[0.06] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#222224]">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Cari nama klien, @instagram, email, atau bio..."
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] py-2.5 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/10 dark:bg-[#1C1C20] dark:text-white"
                />
              </div>
              <Link
                href="/admin/orders"
                className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white"
              >
                <Database className="h-3.5 w-3.5" />
                Buka Portal Order &amp; Adjust Poin
              </Link>
            </div>

            {rankedMembers.length === 0 ? (
              <div className="rounded-3xl border border-black/[0.06] bg-white px-6 py-14 text-center dark:border-white/[0.08] dark:bg-[#222224]">
                <Users className="mx-auto h-10 w-10 text-[#86868B]" />
                <p className="mt-3 text-sm font-bold text-[#1D1D1F] dark:text-white">
                  Belum ada member terdaftar.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rankedMembers
                  .filter((r) => {
                    const q = clientSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      r.member.full_name.toLowerCase().includes(q) ||
                      r.member.email.toLowerCase().includes(q) ||
                      r.member.instagram_username.toLowerCase().includes(q) ||
                      r.member.member_code.toLowerCase().includes(q) ||
                      (r.member.bio || "").toLowerCase().includes(q)
                    );
                  })
                  .map((entry) => {
                    const tier = getMemberTier(entry.member.lifetime_points || 0);
                    const medal = `#${entry.rank}`;
                    return (
                      <div
                        key={entry.member.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-black/[0.06] bg-white p-5 shadow-sm transition-all hover:border-sky-500/35 dark:border-white/[0.08] dark:bg-[#222224]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-sm font-black text-amber-700 dark:bg-amber-400/20 dark:text-amber-200">
                            {medal}
                          </span>
                          {entry.member.avatar_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={entry.member.avatar_url}
                              alt={entry.member.full_name}
                              className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/20"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-sm font-black text-white">
                              {entry.member.full_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="truncate text-base font-extrabold text-[#1D1D1F] dark:text-white">
                                {entry.member.full_name}
                              </h4>
                              <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-200">
                                {tier.emoji} {tier.name}
                              </span>
                              <span className="rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[10px] font-bold text-[#6E6E73] dark:bg-white/10 dark:text-zinc-300">
                                {entry.member.member_code}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[#6E6E73] dark:text-zinc-400">
                              {entry.member.instagram_username} ·{" "}
                              {entry.member.email}
                              {entry.member.bio ? ` · "${entry.member.bio}"` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="rounded-2xl bg-[#F5F5F7] px-3 py-1.5 text-center dark:bg-white/[0.06]">
                            <p className="text-sm font-black text-[#1D1D1F] dark:text-white">
                              {entry.totalOrders}x
                            </p>
                            <p className="text-[10px] text-[#6E6E73] dark:text-zinc-400">
                              Order
                            </p>
                          </div>
                          <div className="rounded-2xl bg-sky-500/15 px-3 py-1.5 text-center">
                            <p className="text-sm font-black text-sky-700 dark:text-sky-200">
                              {entry.member.points_balance}
                            </p>
                            <p className="text-[10px] text-sky-700/80 dark:text-sky-300">
                              Poin
                            </p>
                          </div>
                          <div className="rounded-2xl bg-emerald-500/15 px-3 py-1.5 text-center">
                            <p className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                              {entry.uploadsCount}
                            </p>
                            <p className="text-[10px] text-emerald-700/80 dark:text-emerald-300">
                              Karya
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectMemberId(entry.member.id)}
                            className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-white"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Lihat Dashboard Klien
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: PORTFOLIO LIST */}
        {activeTab === "portfolios" && (
          <div className="mt-2 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-2xl">
                  Portofolio
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-zinc-400">
                  {portfolios.length} karya · {publishedCount} Published ·{" "}
                  {draftCount} Draft
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPortfolio(null);
                  setModalOpen(true);
                }}
                className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-white sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Tambah Portofolio
              </button>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((item) => {
              const isItemStory = item.media_type === "instastory";
              return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-apple-card transition-all hover:shadow-apple dark:border-sky-200/[0.10] dark:bg-[#141E36]"
              >
                <div
                  className={cn(
                    "relative w-full overflow-hidden bg-[#161616]",
                    isItemStory ? "aspect-[9/16]" : "aspect-[3/4]"
                  )}
                >
                  {isItemStory && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.cover_image || item.slides[0]}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl"
                    />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.cover_image || item.slides[0]}
                    alt={item.title}
                    loading="lazy"
                    className={cn(
                      "relative h-full w-full",
                      isItemStory ? "object-contain" : "object-cover"
                    )}
                  />

                  <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md",
                        item.status === "published"
                          ? "bg-emerald-500/90 text-white"
                          : "bg-amber-400/95 text-[#1D1D1F]"
                      )}
                    >
                      {item.status === "published" ? "Published" : "Draft"}
                    </span>
                    <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                      {item.media_type === "instastory" ? "Story" : "Feed"}{" "}
                      · {item.slide_count}
                    </span>
                  </div>

                  {(item.is_featured_hero || item.is_featured_autoplay) && (
                    <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
                      {item.is_featured_hero && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10.5px] font-bold text-[#1D1D1F] shadow-sm">
                          <Sparkles className="h-3 w-3 text-amber-500" />
                          Showcase Utama
                        </span>
                      )}
                      {item.is_featured_autoplay && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1D1D1F]/90 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-sm backdrop-blur-md">
                          <Play className="h-2.5 w-2.5 fill-emerald-400 text-emerald-400" />
                          Auto-Play 3
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="line-clamp-2 text-base font-bold text-[#1D1D1F] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#86868B] dark:text-zinc-400">
                      {item.category} · {formatDateId(item.posted_at)}
                    </p>
                    {item.design_concept && (
                      <p className="mt-1 line-clamp-1 text-[11px] font-medium text-[#6E6E73] dark:text-zinc-400">
                        Tema: {item.design_concept}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-black/[0.05] pt-3.5 dark:border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPortfolio(item);
                        setModalOpen(true);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F5F5F7] py-2 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-black/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleHero(item)}
                      title={
                        item.is_featured_hero
                          ? "Hapus dari Sorotan Showcase Utama"
                          : "Tampilkan di Sorotan Showcase Utama (bisa banyak)"
                      }
                      className={cn(
                        "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors",
                        item.is_featured_hero
                          ? "border-amber-400/50 bg-amber-50 text-amber-500 dark:bg-amber-500/20 dark:text-amber-300"
                          : "border-black/10 text-[#6E6E73] hover:bg-[#F5F5F7] dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10"
                      )}
                    >
                      <Star
                        className={cn(
                          "h-3.5 w-3.5",
                          item.is_featured_hero && "fill-current"
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleAutoPlay(item)}
                      title={
                        item.is_featured_autoplay
                          ? "Hapus dari Sorotan Auto-Play 3 Karya"
                          : "Tampilkan di Sorotan Auto-Play (maks. 3 karya bergerak otomatis)"
                      }
                      className={cn(
                        "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors",
                        item.is_featured_autoplay
                          ? "border-emerald-400/50 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : "border-black/10 text-[#6E6E73] hover:bg-[#F5F5F7] dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10"
                      )}
                    >
                      <Play
                        className={cn(
                          "h-3.5 w-3.5",
                          item.is_featured_autoplay && "fill-current"
                        )}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(item)}
                      title={
                        item.status === "published"
                          ? "Jadikan Draft"
                          : "Publish sekarang"
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] dark:border-white/10 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      {item.status === "published" ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeletePortfolio(item)}
                      title="Hapus portofolio"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
            </div>
          </div>
        )}

        {/* TAB 2: SETTINGS (HARGA PAKET, WHATSAPP, ACCENT COLOR, PROFILE) */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-6 grid gap-6 lg:grid-cols-12"
          >
            <AdminSupabaseStatusCard />
            <AdminNotificationStatusCard />

            {/* Pricing & WhatsApp */}
            <div className="space-y-5 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] sm:p-7 lg:col-span-7 [&_input]:dark:border-white/10 [&_input]:dark:bg-[#1C1C20] [&_input]:dark:text-white [&_label]:dark:text-zinc-200 [&_textarea]:dark:border-white/10 [&_textarea]:dark:bg-[#1C1C20] [&_textarea]:dark:text-white">
              <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Harga Paket &amp; Kontak Admin
              </h3>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    1–5 Slide (/ slide)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_tier_1_5}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_tier_1_5: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: {formatRupiah(settingsForm.price_tier_1_5)}/slide
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    6–10 Slide (/ slide)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_tier_6_10}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_tier_6_10: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: {formatRupiah(settingsForm.price_tier_6_10)}/slide
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    11–15 Slide (/ slide)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_tier_11_15}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_tier_11_15: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: {formatRupiah(settingsForm.price_tier_11_15)}/slide
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    16–20 Slide (/ slide)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_tier_16_20}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_tier_16_20: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: {formatRupiah(settingsForm.price_tier_16_20)}/slide
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Instastory (/ story)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_instastory}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_instastory: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: {formatRupiah(settingsForm.price_instastory)}/story
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Add-On Footage (Flat)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={settingsForm.price_addon_footage}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        price_addon_footage: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm font-bold text-[#1D1D1F] outline-none focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#86868B]">
                    Tampil: +{formatRupiah(settingsForm.price_addon_footage)} flat
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                  Nomor WhatsApp Admin (Format 628xxx)
                </label>
                <input
                  type="text"
                  value={settingsForm.whatsapp_number}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      whatsapp_number: e.target.value,
                    }))
                  }
                  placeholder="6285855179986"
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                />
                <p className="mt-1 text-xs text-[#86868B]">
                  Semua tombol Order, Bikin Kayak Gini, dan Klaim Hadiah Game
                  otomatis mengarah ke nomor ini.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Nama Studio / Subtitle
                  </label>
                  <input
                    type="text"
                    value={settingsForm.studio_subtitle}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        studio_subtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Nama Pelaku Usaha
                  </label>
                  <input
                    type="text"
                    value={settingsForm.company_name}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        company_name: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                  Tagline Resmi Studio
                </label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      tagline: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Handle Instagram
                  </label>
                  <input
                    type="text"
                    value={settingsForm.instagram_handle}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        instagram_handle: e.target.value,
                      }))
                    }
                    placeholder="@daofeed.in"
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Link Instagram
                  </label>
                  <input
                    type="url"
                    value={settingsForm.instagram_url}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        instagram_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Link Bio.site / Linktree
                  </label>
                  <input
                    type="url"
                    value={settingsForm.bio_site_url}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        bio_site_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Link TikTok
                  </label>
                  <input
                    type="url"
                    value={settingsForm.tiktok_url}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        tiktok_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Email Bisnis
                  </label>
                  <input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        email: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Alamat Studio
                  </label>
                  <input
                    type="text"
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        address: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Kode Pos
                  </label>
                  <input
                    type="text"
                    value={settingsForm.postal_code}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        postal_code: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                  Ringkasan Bisnis (Tentang Kami)
                </label>
                <textarea
                  rows={3}
                  value={settingsForm.about_description}
                  onChange={(e) =>
                    setSettingsForm((s) => ({
                      ...s,
                      about_description: e.target.value,
                    }))
                  }
                  className="w-full resize-none rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Visi
                  </label>
                  <textarea
                    rows={3}
                    value={settingsForm.vision}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        vision: e.target.value,
                      }))
                    }
                    className="w-full resize-none rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F]">
                    Misi
                  </label>
                  <textarea
                    rows={3}
                    value={settingsForm.mission}
                    onChange={(e) =>
                      setSettingsForm((s) => ({
                        ...s,
                        mission: e.target.value,
                      }))
                    }
                    className="w-full resize-none rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm text-[#1D1D1F] outline-none focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Accent Color Picker */}
            <div className="space-y-5 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] sm:p-7 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-[#1D1D1F] dark:text-white" />
                <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                  Warna Aksen Website
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                Ubah warna aksen tombol, badge, indikator slide, dan highlight
                seluruh website ALAMDA CREACTIVE STUDIO kapan saja.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                {ACCENT_PRESETS.map((preset) => {
                  const selected =
                    settingsForm.accent_color.toLowerCase() ===
                    preset.value.toLowerCase();
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        persistQuickThemePatch(
                          { accent_color: preset.value },
                          `Warna aksen ${preset.name} diterapkan ke semua halaman.`
                        )
                      }
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-all",
                        selected
                          ? "border-[#1D1D1F] bg-[#F5F5F7] dark:border-white dark:bg-white/10"
                          : "border-black/[0.08] bg-white hover:bg-[#FBFBFD] dark:border-white/10 dark:bg-[#222224] dark:hover:bg-white/[0.06]"
                      )}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full shadow-inner"
                        style={{ backgroundColor: preset.value }}
                      />
                      <span className="truncate text-[#1D1D1F] dark:text-zinc-100">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-[#F5F5F7] p-3.5 dark:bg-white/[0.06]">
                <input
                  type="color"
                  value={settingsForm.accent_color}
                  onChange={(e) =>
                      persistQuickThemePatch(
                        { accent_color: e.target.value },
                        "Warna aksen custom diterapkan ke semua halaman.",
                        350
                      )
                    }
                    className="h-10 w-12 cursor-pointer rounded-xl border-0 bg-transparent"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                      Warna Custom Hex
                    </p>
                    <p className="font-mono text-xs text-[#6E6E73] dark:text-zinc-400">
                      {settingsForm.accent_color.toUpperCase()}
                    </p>
                  </div>
                </div>

              <div className="border-t border-black/[0.06] pt-5 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="h-4 w-4"
                    style={{
                      color: settingsForm.dark_neon_color || "#A855F7",
                    }}
                  />
                  <h4 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                    Warna Neon Tema Gelap (Dark Mode)
                  </h4>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                  Atur warna shadow neon pada Mode Gelap (dasar hitam logo{" "}
                  <code>#1C1C1C</code>, halus di halaman umum &amp; lebih
                  menonjol di bagian Showcase).
                </p>

                {/* Live Mini Preview of Matte #1C1C1C + Neon Glow */}
                <div
                  className="relative mt-3 overflow-hidden rounded-2xl border bg-[#1C1C1C] p-3.5 text-white"
                  style={{
                    borderColor: `${settingsForm.dark_neon_color || "#A855F7"}55`,
                    boxShadow: `0 12px 32px -12px ${settingsForm.dark_neon_color || "#A855F7"}66`,
                  }}
                >
                  <div
                    className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-40 blur-2xl"
                    style={{
                      backgroundColor:
                        settingsForm.dark_neon_color || "#A855F7",
                    }}
                  />
                  <div className="relative flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        Preview Showcase Gelap
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-white">
                        Hitam Logo #1C1C1C + Neon{" "}
                        {(settingsForm.dark_neon_color || "#A855F7").toUpperCase()}
                      </p>
                    </div>
                    <span
                      className="h-7 w-7 shrink-0 rounded-full ring-2 ring-white/25"
                      style={{
                        backgroundColor:
                          settingsForm.dark_neon_color || "#A855F7",
                        boxShadow: `0 0 18px ${settingsForm.dark_neon_color || "#A855F7"}`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {DARK_NEON_PRESETS.map((preset) => {
                    const currentNeon = (
                      settingsForm.dark_neon_color || "#A855F7"
                    ).toLowerCase();
                    const selected = currentNeon === preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() =>
                          persistQuickThemePatch(
                            { dark_neon_color: preset.value },
                            `Warna neon ${preset.name} diterapkan ke semua halaman.`
                          )
                        }
                        className={cn(
                          "flex items-center gap-2 rounded-2xl border p-2.5 text-left text-xs font-semibold transition-all",
                          selected
                            ? "border-[#1D1D1F] bg-[#F5F5F7] dark:border-white dark:bg-white/10"
                            : "border-black/[0.08] bg-white hover:bg-[#FBFBFD] dark:border-white/10 dark:bg-[#222224] dark:hover:bg-white/[0.06]"
                        )}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: preset.value,
                            boxShadow: `0 0 10px ${preset.value}88`,
                          }}
                        />
                        <span className="truncate text-[#1D1D1F] dark:text-zinc-100">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center gap-3 rounded-2xl bg-[#F5F5F7] p-3 dark:bg-white/[0.06]">
                  <input
                    type="color"
                    value={settingsForm.dark_neon_color || "#A855F7"}
                    onChange={(e) =>
                      persistQuickThemePatch(
                        { dark_neon_color: e.target.value },
                        "Warna neon custom diterapkan ke semua halaman.",
                        350
                      )
                    }
                    className="h-9 w-11 cursor-pointer rounded-xl border-0 bg-transparent"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                      Neon Custom Hex
                    </p>
                    <p className="font-mono text-xs text-[#6E6E73] dark:text-zinc-400">
                      {(settingsForm.dark_neon_color || "#A855F7").toUpperCase()}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="liquid-glass-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Semua Pengaturan
              </button>
            </div>

            {/* Showcase Highlights Manager (Unlimited Hero Carousel + Max-3 Auto-Play Reel) */}
            <div className="space-y-6 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] sm:p-7 lg:col-span-12">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-black/[0.06] pb-4 dark:border-white/[0.08]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                    Kurasi Halaman Utama
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                    Pengaturan Sorotan Showcase Home
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-zinc-400">
                    Pilih karya mana yang tampil di Carousel Showcase Utama (bisa banyak) dan di Preview Auto-Play 3 Karya yang bergerak otomatis tanpa klik. Perubahan langsung tersimpan.
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Block A: Unlimited Main Showcase Carousel */}
                <div className="rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-4 dark:border-white/[0.08] dark:bg-[#1B1B1E] sm:p-5">
                  <div className="mb-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                        <h4 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                          Sorotan Showcase Utama
                        </h4>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-zinc-400">
                        Carousel 3D di bawah Hero · Bisa memilih banyak karya.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-400/20 dark:text-amber-300">
                      {portfolios.filter((p) => p.status === "published" && p.is_featured_hero).length}{" "}
                      dipilih
                    </span>
                  </div>

                  <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {portfolios
                      .filter((p) => p.status === "published")
                      .map((item) => {
                        const active = Boolean(item.is_featured_hero);
                        return (
                          <button
                            key={`hero-pick-${item.id}`}
                            type="button"
                            onClick={() => handleToggleHero(item)}
                            className={cn(
                              "flex cursor-pointer items-center gap-3 rounded-xl border p-2 text-left transition-all",
                              active
                                ? "border-amber-400/60 bg-amber-50/70 dark:border-amber-400/40 dark:bg-amber-500/15"
                                : "border-black/[0.06] bg-white hover:border-black/15 dark:border-white/[0.08] dark:bg-[#242426] dark:hover:border-white/20"
                            )}
                          >
                            <div
                              className={cn(
                                "shrink-0 overflow-hidden rounded-lg bg-[#141414]",
                                item.media_type === "instastory"
                                  ? "aspect-[9/16] h-14"
                                  : "aspect-[3/4] h-14"
                              )}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.cover_image || item.slides[0]}
                                alt={item.title}
                                className={cn(
                                  "h-full w-full",
                                  item.media_type === "instastory"
                                    ? "object-contain"
                                    : "object-cover"
                                )}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#1D1D1F] dark:text-white">
                                {item.title}
                              </p>
                              <p className="truncate text-[10.5px] text-[#6E6E73] dark:text-zinc-400">
                                {item.category} · {item.slide_count} slide
                              </p>
                            </div>
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px]",
                                active
                                  ? "border-amber-500 bg-amber-500 text-white"
                                  : "border-black/15 text-transparent dark:border-white/20"
                              )}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Block B: Max-3 Auto-Play Moving Showcase */}
                <div className="rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-4 dark:border-white/[0.08] dark:bg-[#1B1B1E] sm:p-5">
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Play className="h-4 w-4 fill-emerald-500 text-emerald-500" />
                        <h4 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                          Sorotan Auto-Play 3 Karya
                        </h4>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-zinc-400">
                        3 kartu yang otomatis menggeser slide tanpa diklik · Maks. 3 karya.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300">
                        {portfolios.filter((p) => p.status === "published" && p.is_featured_autoplay).length}{" "}
                        / 3 dipilih
                      </span>
                      {portfolios.some((p) => p.is_featured_autoplay) && (
                        <button
                          type="button"
                          onClick={handleResetAutoPlay}
                          className="cursor-pointer rounded-full border border-black/10 px-2.5 py-1 text-[11px] font-semibold text-[#6E6E73] transition-colors hover:bg-black/5 hover:text-[#1D1D1F] dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                        >
                          Otomatis
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {portfolios
                      .filter((p) => p.status === "published")
                      .map((item) => {
                        const active = Boolean(item.is_featured_autoplay);
                        const atLimit =
                          portfolios.filter((p) => p.is_featured_autoplay)
                            .length >= 3;
                        return (
                          <button
                            key={`autoplay-pick-${item.id}`}
                            type="button"
                            onClick={() => handleToggleAutoPlay(item)}
                            className={cn(
                              "flex cursor-pointer items-center gap-3 rounded-xl border p-2 text-left transition-all",
                              active
                                ? "border-emerald-500/60 bg-emerald-50/70 dark:border-emerald-400/40 dark:bg-emerald-500/15"
                                : atLimit
                                ? "border-black/[0.05] bg-white/60 opacity-60 hover:opacity-85 dark:border-white/[0.06] dark:bg-[#242426]/60"
                                : "border-black/[0.06] bg-white hover:border-black/15 dark:border-white/[0.08] dark:bg-[#242426] dark:hover:border-white/20"
                            )}
                          >
                            <div
                              className={cn(
                                "shrink-0 overflow-hidden rounded-lg bg-[#141414]",
                                item.media_type === "instastory"
                                  ? "aspect-[9/16] h-14"
                                  : "aspect-[3/4] h-14"
                              )}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.cover_image || item.slides[0]}
                                alt={item.title}
                                className={cn(
                                  "h-full w-full",
                                  item.media_type === "instastory"
                                    ? "object-contain"
                                    : "object-cover"
                                )}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#1D1D1F] dark:text-white">
                                {item.title}
                              </p>
                              <p className="truncate text-[10.5px] text-[#6E6E73] dark:text-zinc-400">
                                {item.category} · {item.slide_count} slide
                              </p>
                            </div>
                            <span
                              className={cn(
                                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px]",
                                active
                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                  : "border-black/15 text-transparent dark:border-white/20"
                              )}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        );
                      })}
                  </div>
                  {!portfolios.some((p) => p.is_featured_autoplay) && (
                    <p className="mt-2.5 text-[11px] text-[#86868B] dark:text-zinc-400">
                      Saat belum ada yang dipilih manual, sistem otomatis menampilkan 3 karya multi-slide terbaik.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Testimonials manager */}
        {activeTab === "testimonials" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddTestimonial}
              className="space-y-4 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] lg:col-span-5 [&_input]:dark:border-white/10 [&_input]:dark:bg-[#1C1C20] [&_input]:dark:text-white [&_textarea]:dark:border-white/10 [&_textarea]:dark:bg-[#1C1C20] [&_textarea]:dark:text-white"
            >
              <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Tambah Testimoni Client
              </h3>
              <input
                type="text"
                required
                value={newTestiName}
                onChange={(e) => setNewTestiName(e.target.value)}
                placeholder="Nama Client (mis. Reza Aditya)"
                className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm outline-none focus:bg-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newTestiHandle}
                  onChange={(e) => setNewTestiHandle(e.target.value)}
                  placeholder="@username_ig"
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm outline-none focus:bg-white"
                />
                <input
                  type="text"
                  value={newTestiRole}
                  onChange={(e) => setNewTestiRole(e.target.value)}
                  placeholder="Profesi / Bisnis"
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm outline-none focus:bg-white"
                />
              </div>
              <textarea
                rows={3}
                required
                value={newTestiContent}
                onChange={(e) => setNewTestiContent(e.target.value)}
                placeholder="Isi chat testimoni dari client..."
                className="w-full resize-none rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm outline-none focus:bg-white"
              />
              <input
                type="text"
                value={newTestiReply}
                onChange={(e) => setNewTestiReply(e.target.value)}
                placeholder="Balasan admin (opsional)"
                className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] px-4 py-3 text-sm outline-none focus:bg-white"
              />
              <button
                type="submit"
                disabled={addingTesti}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white shadow-apple transition-all hover:brightness-110 disabled:opacity-60"
                style={{ backgroundColor: settingsForm.accent_color }}
              >
                {addingTesti && <Loader2 className="h-4 w-4 animate-spin" />}
                Tambah Testimoni
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-4 rounded-3xl border border-black/[0.07] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#222224]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                      {t.client_name}{" "}
                      <span className="font-normal text-[#86868B] dark:text-zinc-400">
                        {t.client_handle}
                      </span>
                    </p>
                    <p className="mt-1.5 text-sm text-[#424245] dark:text-zinc-300">
                      {t.content}
                    </p>
                    {t.chat_reply && (
                      <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                        Balasan Studio: {t.chat_reply}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTestimonial(t.id)}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 sm:h-9 sm:w-9"
                    title="Hapus testimoni"
                    aria-label={`Hapus testimoni ${t.client_name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Portfolio Modal */}
      {modalOpen && (
        <PortfolioFormModal
          existingPortfolio={editingPortfolio}
          storageMode={storageMode}
          onClose={() => {
            setModalOpen(false);
            setEditingPortfolio(null);
          }}
          onSaved={handlePortfolioSaved}
        />
      )}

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

      {/* Admin Manual Order Modal */}
      <AdminManualOrderModal
        isOpen={manualOrderOpen}
        settings={settingsForm}
        clients={existingClients}
        onClose={() => setManualOrderOpen(false)}
        onCreated={(created) => {
          setOrders((prev) => [created, ...prev]);
          setManualOrderOpen(false);
          setActiveTab("projects");
          showToast(
            `Proyek ${created.order_code} (${created.client_name}) berhasil dicatat.`
          );
          router.refresh();
        }}
      />

      {/* Liquid Floating Orb Mobile Bottom Navigation Bar (Video-Inspired) */}
      <nav
        aria-label="Navigasi aplikasi admin"
        className="fixed inset-x-0 bottom-0 z-40 rounded-t-[26px] border-t border-black/[0.08] bg-white/95 shadow-[0_-12px_36px_-12px_rgba(15,23,42,0.18)] backdrop-blur-xl dark:border-white/[0.09] dark:bg-[#18181C]/95 dark:shadow-[0_-12px_36px_-12px_rgba(0,0,0,0.65)] lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5 px-2 pb-2 pt-1.5">
          {[
            { id: "ringkasan" as const, label: "Ringkasan", icon: LayoutDashboard },
            { id: "projects" as const, label: "Proyek", icon: FolderKanban },
            { id: "invoices" as const, label: "Invoice", icon: FileText },
            { id: "finance" as const, label: "Keuangan", icon: Wallet },
            { id: "settings" as const, label: "Pengaturan", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[50px] cursor-pointer flex-col items-center justify-end gap-1 rounded-2xl pb-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60",
                  active
                    ? "text-[#1D1D1F] dark:text-white"
                    : "text-[#86868B] dark:text-zinc-500"
                )}
              >
                <span className="relative flex h-9 w-9 items-center justify-center">
                  {active && (
                    <motion.span
                      layoutId="admin-mobile-liquid-orb"
                      transition={{
                        type: "spring",
                        stiffness: 360,
                        damping: 26,
                        mass: 0.7,
                      }}
                      className="pointer-events-none absolute -top-4 left-1/2 h-11 w-11 -translate-x-1/2 rounded-full ring-4 ring-[#F5F5F7] dark:ring-[#141416]"
                      style={{
                        background:
                          "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.34), transparent 55%), var(--accent-color)",
                        boxShadow:
                          "0 10px 24px -4px var(--neon-glow-showcase), inset 0 1px 1px rgba(255,255,255,0.45)",
                      }}
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-[18px] w-[18px] transition-all duration-200",
                      active ? "-translate-y-2.5 text-white" : ""
                    )}
                    strokeWidth={active ? 2.2 : 1.9}
                  />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Official Studio Invoice Generator & Direct WhatsApp Modal */}
      <AdminInvoiceModal
        order={invoiceOrder}
        linkedMember={
          invoiceOrder?.member_id
            ? members.find((m) => m.id === invoiceOrder.member_id) || null
            : null
        }
        settings={settingsForm}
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

      {/* Live New Order Notification Pop-up & Browser Alert */}
      <AdminOrderNotifier
        initialOrders={orders}
        onOrdersUpdated={(latest) => setOrders(latest)}
        onOpenProjects={() => setActiveTab("projects")}
      />
      </div>
    </div>
  );
}
