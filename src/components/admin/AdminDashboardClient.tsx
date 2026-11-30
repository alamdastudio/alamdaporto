"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import {
  ACCENT_PRESETS,
  Portfolio,
  SiteSettings,
  Testimonial,
} from "@/types/database";
import { PortfolioFormModal } from "@/components/admin/PortfolioFormModal";
import {
  ThemeModeToggle,
  useSiteSettings,
} from "@/components/providers/SiteThemeProvider";
import { cn, formatDateId, formatRupiah } from "@/lib/utils";

interface AdminDashboardClientProps {
  initialPortfolios: Portfolio[];
  initialSettings: SiteSettings;
  initialTestimonials: Testimonial[];
  adminEmail?: string;
  storageMode?: "supabase" | "local";
}

type AdminTab = "portfolios" | "settings" | "testimonials";

export function AdminDashboardClient({
  initialPortfolios,
  initialSettings,
  initialTestimonials,
  adminEmail,
  storageMode = "local",
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { setSettings: setGlobalSettings } = useSiteSettings();

  const [activeTab, setActiveTab] = useState<AdminTab>("portfolios");
  const [portfolios, setPortfolios] = useState<Portfolio[]>(initialPortfolios);
  const [settingsForm, setSettingsForm] =
    useState<SiteSettings>(initialSettings);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(initialTestimonials);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(
    null
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string>("");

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
        ? "Portfolio berhasil di-Publish & langsung tampil di Home! 🚀"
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
        ? `"${item.title}" ditambahkan ke showcase Hero Home ⭐`
        : `"${item.title}" dihapus dari showcase Hero Home`
    );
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
        ? `"${item.title}" sekarang tayang di Home ✨`
        : `"${item.title}" dipindahkan ke Draft`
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

      setGlobalSettings(settingsForm);
      showToast("Pengaturan Harga, WhatsApp, Profil & Tema tersimpan! ✨");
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
          role_or_category: newTestiRole.trim() || "Client DaoFeed",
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
      showToast("Testimoni baru berhasil ditambahkan! 💖");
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

  return (
    <div className="min-h-screen bg-[#FBFBFD] pb-20 dark:bg-[#09090B]">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#121215]/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/daofeed-avatar.webp"
              alt="Logo DaoFeed"
              className="h-9 w-9 rounded-xl object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/15"
            />
            <div>
              <h1 className="text-base font-extrabold leading-tight text-[#1D1D1F] dark:text-white">
                DaoFeed Admin
              </h1>
              <p className="text-[11px] text-[#86868B] dark:text-zinc-400">
                {storageMode === "supabase"
                  ? adminEmail || "Terhubung ke Supabase Cloud"
                  : `${adminEmail || "Admin"} · Penyimpanan Lokal Aktif`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeModeToggle compact />
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-100 dark:hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lihat Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-[#1D1D1F] px-5 py-3.5 text-sm font-semibold text-white shadow-2xl dark:border dark:border-white/15 dark:bg-[#1C1C20]">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Top Action Hero Banner */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-[30px] border border-black/[0.06] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#141417] sm:flex-row sm:items-center sm:p-7">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              Halo Admin! Mau Upload Karya Baru? ✨
            </h2>
            <p className="mt-1 text-sm text-[#6E6E73] dark:text-zinc-400">
              Total <strong className="text-[#1D1D1F] dark:text-white">{portfolios.length}</strong> portfolio (
              <span className="text-emerald-600 dark:text-emerald-400">{publishedCount} Published</span>
              , <span className="text-amber-600 dark:text-amber-400">{draftCount} Draft</span>
              , <span className="text-sky-600 dark:text-sky-400">⭐ {heroCount} di Hero</span>)
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingPortfolio(null);
              setModalOpen(true);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-apple transition-all hover:scale-[1.02] hover:brightness-110 active:scale-[0.98] sm:w-auto"
            style={{ backgroundColor: settingsForm.accent_color }}
          >
            <Plus className="h-5 w-5" />
            Tambah Portfolio Baru
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {[
            {
              id: "portfolios" as const,
              label: `Semua Portfolio (${portfolios.length})`,
              icon: Layers,
            },
            {
              id: "settings" as const,
              label: "Harga, WhatsApp & Tema",
              icon: Settings,
            },
            {
              id: "testimonials" as const,
              label: `Testimoni (${testimonials.length})`,
              icon: MessageSquareQuote,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all",
                  active
                    ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1D1D1F]"
                    : "border border-black/[0.08] bg-white text-[#6E6E73] hover:text-[#1D1D1F] dark:border-white/10 dark:bg-[#141417] dark:text-zinc-400 dark:hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PORTFOLIO LIST */}
        {activeTab === "portfolios" && (
          <div className="mt-6 grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((item) => {
              const isItemStory = item.media_type === "instastory";
              return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[28px] border border-black/[0.07] bg-white shadow-apple-card transition-all hover:shadow-apple dark:border-sky-200/[0.10] dark:bg-[#141E36]"
              >
                <div
                  className={cn(
                    "relative w-full overflow-hidden bg-[#0E1526]",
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
                      {item.media_type === "instastory" ? "📱 Story" : "📸 Feed"}{" "}
                      · {item.slide_count}
                    </span>
                  </div>

                  {item.is_featured_hero && (
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#1D1D1F] shadow-sm">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      Hero Home
                    </span>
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
                          ? "Hapus dari Hero Home"
                          : "Tampilkan di Hero Home (bisa lebih dari 1)"
                      }
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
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
                      title="Hapus portfolio"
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
        )}

        {/* TAB 2: SETTINGS (HARGA PAKET, WHATSAPP, ACCENT COLOR, PROFILE) */}
        {activeTab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-6 grid gap-6 lg:grid-cols-12"
          >
            {/* Pricing & WhatsApp */}
            <div className="space-y-5 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#141417] sm:p-7 lg:col-span-7 [&_input]:dark:border-white/10 [&_input]:dark:bg-[#1C1C20] [&_input]:dark:text-white [&_label]:dark:text-zinc-200 [&_textarea]:dark:border-white/10 [&_textarea]:dark:bg-[#1C1C20] [&_textarea]:dark:text-white">
              <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Harga Paket &amp; Kontak Admin 💸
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
                    6–10 Slide (/ slide) 🔥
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
                    16–20 Slide (/ slide) 💸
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
            <div className="space-y-5 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#141417] sm:p-7 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-[#1D1D1F] dark:text-white" />
                <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                  Warna Aksen Website 🎨
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                Ubah warna aksen tombol, badge, indikator slide, dan highlight
                seluruh website DaoFeed kapan saja.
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
                        setSettingsForm((s) => ({
                          ...s,
                          accent_color: preset.value,
                        }))
                      }
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-all",
                        selected
                          ? "border-[#1D1D1F] bg-[#F5F5F7] dark:border-white dark:bg-white/10"
                          : "border-black/[0.08] bg-white hover:bg-[#FBFBFD] dark:border-white/10 dark:bg-[#1C1C20] dark:hover:bg-white/[0.06]"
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
                    setSettingsForm((s) => ({
                      ...s,
                      accent_color: e.target.value,
                    }))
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

              <button
                type="submit"
                disabled={savingSettings}
                className="flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold text-white shadow-apple transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                style={{ backgroundColor: settingsForm.accent_color }}
              >
                {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                Simpan Semua Pengaturan ✨
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: TESTIMONIALS MANAGER */}
        {activeTab === "testimonials" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddTestimonial}
              className="space-y-4 rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-apple-card dark:border-white/[0.08] dark:bg-[#141417] lg:col-span-5 [&_input]:dark:border-white/10 [&_input]:dark:bg-[#1C1C20] [&_input]:dark:text-white [&_textarea]:dark:border-white/10 [&_textarea]:dark:bg-[#1C1C20] [&_textarea]:dark:text-white"
            >
              <h3 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                Tambah Testimoni Client 💖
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
                  className="flex items-start justify-between gap-4 rounded-3xl border border-black/[0.07] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#141417]"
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
                        Balasan DaoFeed: {t.chat_reply}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTestimonial(t.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                    title="Hapus testimoni"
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
          onClose={() => {
            setModalOpen(false);
            setEditingPortfolio(null);
          }}
          onSaved={handlePortfolioSaved}
        />
      )}
    </div>
  );
}
