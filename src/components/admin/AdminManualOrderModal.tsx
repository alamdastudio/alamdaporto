"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Plus,
  Loader2,
  UserCheck,
  Layers,
  Smartphone,
  Film,
  Zap,
  Instagram,
  Music2,
  FolderOpen,
  Sparkles,
  FilePlus2,
  Phone,
  Calendar,
} from "lucide-react";
import {
  CATEGORY_FOLLOWUP_FIELDS,
  ClientOrder,
  DESIGN_CONCEPT_OPTIONS,
  MemberPublic,
  ORDER_STATUS_OPTIONS,
  OrderStatus,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
  SiteSettings,
} from "@/types/database";
import { calculateOrderPrice, OrderServiceType } from "@/lib/pricing";
import { calculateOrderPoints } from "@/lib/loyalty";
import { cn, formatRupiah } from "@/lib/utils";

interface AdminManualOrderModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  members: MemberPublic[];
  onClose: () => void;
  onCreated: (order: ClientOrder) => void;
}

export function AdminManualOrderModal({
  isOpen,
  settings,
  members,
  onClose,
  onCreated,
}: AdminManualOrderModalProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [momentCategory, setMomentCategory] =
    useState<PortfolioCategory>("Pendakian Gunung");
  const [momentDetails, setMomentDetails] = useState<Record<string, string>>(
    {}
  );
  const [designConcept, setDesignConcept] = useState<string>(
    DESIGN_CONCEPT_OPTIONS[0].value
  );
  const [serviceType, setServiceType] = useState<OrderServiceType>("feed");
  const [quantity, setQuantity] = useState<number>(10);
  const [includeAddon, setIncludeAddon] = useState<boolean>(false);
  const [useFastTrack, setUseFastTrack] = useState<boolean>(false);
  const [customTotalOverride, setCustomTotalOverride] = useState<string>("");
  const [status, setStatus] = useState<OrderStatus>("baru");
  const [dueDate, setDueDate] = useState("");
  const [driveLink, setDriveLink] = useState("");
  const [notes, setNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    const found = members.find((m) => m.id === memberId);
    if (found) {
      setClientName(found.full_name);
      setClientWhatsapp(found.whatsapp_number || "");
      setInstagram(found.instagram_username || "");
      setTiktok(found.tiktok_username || "");
    }
  };

  const detailFields = CATEGORY_FOLLOWUP_FIELDS[momentCategory] || [];

  const pricing = useMemo(
    () => calculateOrderPrice(serviceType, quantity, includeAddon, settings),
    [settings, serviceType, quantity, includeAddon]
  );

  const parsedCustomTotal = customTotalOverride.trim()
    ? Math.max(0, Number(customTotalOverride.replace(/\D/g, "")) || 0)
    : null;
  const effectiveTotal =
    parsedCustomTotal !== null ? parsedCustomTotal : pricing.total;

  const previewPoints = useMemo(() => {
    if (!selectedMember) return 0;
    return calculateOrderPoints(
      effectiveTotal,
      includeAddon,
      useFastTrack,
      selectedMember.lifetime_points || 0
    );
  }, [selectedMember, effectiveTotal, includeAddon, useFastTrack]);

  const resetForm = () => {
    setSelectedMemberId("");
    setClientName("");
    setClientWhatsapp("");
    setInstagram("");
    setTiktok("");
    setMomentCategory("Pendakian Gunung");
    setMomentDetails({});
    setDesignConcept(DESIGN_CONCEPT_OPTIONS[0].value);
    setServiceType("feed");
    setQuantity(10);
    setIncludeAddon(false);
    setUseFastTrack(false);
    setCustomTotalOverride("");
    setStatus("baru");
    setDueDate("");
    setDriveLink("");
    setNotes("");
    setAdminNotes("");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!clientName.trim()) {
      setError("Nama lengkap klien wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanedDetails: Record<string, string> = {};
      for (const field of detailFields) {
        const val = (momentDetails[field.key] || "").trim();
        if (val) cleanedDetails[field.key] = val;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          is_admin_manual: true,
          member_id: selectedMemberId || null,
          client_name: clientName.trim(),
          client_whatsapp: clientWhatsapp.trim() || null,
          instagram_username: instagram.trim() || "-",
          tiktok_username: tiktok.trim() || null,
          moment_category: momentCategory,
          moment_details: cleanedDetails,
          design_concept: designConcept,
          service_type: serviceType,
          quantity,
          unit_price: pricing.unitPrice,
          include_addon: includeAddon,
          addon_price: pricing.addonPrice,
          use_fast_track: useFastTrack,
          estimated_total: effectiveTotal,
          drive_link: driveLink.trim() || null,
          notes: notes.trim() || null,
          admin_notes: adminNotes.trim() || null,
          due_date: dueDate || null,
          status,
        }),
      });

      const data = (await res.json()) as ClientOrder & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan order manual.");
      }

      resetForm();
      onCreated(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan order manual."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-md sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-modal relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[32px]">
        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] bg-white/60 px-5 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#1E1E20]/70 sm:px-7 sm:py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <FilePlus2 className="h-3 w-3" />
              <span>Pencatatan Pesanan Manual</span>
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-xl">
              Tambah Pesanan Baru
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
              Catat pesanan klien secara manual agar jadwal produksi, laporan
              pendapatan, invoice, dan poin member tersinkronisasi otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 dark:border-white/12 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7"
        >
          {/* 1. Optional Member Link */}
          <div className="rounded-2xl border border-black/[0.07] bg-white/75 p-4 dark:border-white/10 dark:bg-[#222224]/80">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
              <UserCheck
                className="h-3.5 w-3.5"
                style={{ color: "var(--accent-color)" }}
              />
              <span>Kaitkan ke Akun Member (Opsional)</span>
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => handleSelectMember(e.target.value)}
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
            >
              <option value="">
                — Klien Non-Member (Tamu) —
              </option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name}{" "}
                  {m.instagram_username ? `(${m.instagram_username})` : ""} ·{" "}
                  {m.member_code} · {m.points_balance} Poin
                </option>
              ))}
            </select>
            {selectedMember && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Terhubung ke <strong>{selectedMember.full_name}</strong> —
                  estimasi bonus <strong>+{previewPoints} Poin</strong>{" "}
                  {status === "selesai"
                    ? "(langsung masuk ke saldo member saat disimpan!)"
                    : "(otomatis masuk saat status diubah ke Selesai)."}
                </span>
              </p>
            )}
          </div>

          {/* 2. Client Identity */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Nama Lengkap Klien <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nama lengkap klien"
                className="w-full rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Nomor WhatsApp Klien (untuk Invoice)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="tel"
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="08xxx / 628xxx"
                  className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Instagram (Opsional)
              </label>
              <div className="relative">
                <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@username"
                  className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                TikTok (Opsional)
              </label>
              <div className="relative">
                <Music2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="text"
                  value={tiktok}
                  onChange={(e) => setTiktok(e.target.value)}
                  placeholder="@tiktok"
                  className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* 3. Moment Category & Dynamic Follow-Up Details */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Kategori Momen
              </label>
              <select
                value={momentCategory}
                onChange={(e) => {
                  setMomentCategory(e.target.value as PortfolioCategory);
                  setMomentDetails({});
                }}
                className="w-full rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                {PORTFOLIO_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.emoji} {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Konsep Desain
              </label>
              <select
                value={designConcept}
                onChange={(e) => setDesignConcept(e.target.value)}
                className="w-full rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                {DESIGN_CONCEPT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {detailFields.length > 0 && (
            <div className="grid gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03] sm:grid-cols-2">
              {detailFields.map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={momentDetails[field.key] || ""}
                    onChange={(e) =>
                      setMomentDetails((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-[#1D1D1F] outline-none focus:border-black/30 dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* 4. Service Type, Quantity, Add-on & Fast Track */}
          <div className="space-y-3 rounded-2xl border border-black/[0.07] bg-white/75 p-4 dark:border-white/10 dark:bg-[#222224]/80">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setServiceType("feed");
                  if (quantity < 1) setQuantity(5);
                }}
                className={cn(
                  "inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all",
                  serviceType === "feed"
                    ? "border-transparent bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                    : "border-black/10 bg-white text-[#6E6E73] dark:border-white/12 dark:bg-[#1C1C1C] dark:text-zinc-300"
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                Feed Carousel
              </button>
              <button
                type="button"
                onClick={() => {
                  setServiceType("instastory");
                  if (quantity > 10) setQuantity(3);
                }}
                className={cn(
                  "inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition-all",
                  serviceType === "instastory"
                    ? "border-transparent bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                    : "border-black/10 bg-white text-[#6E6E73] dark:border-white/12 dark:bg-[#1C1C1C] dark:text-zinc-300"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Instastory
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                  Jumlah {serviceType === "feed" ? "Slide" : "Story"}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.max(1, Math.min(50, Number(e.target.value) || 1))
                      )
                    }
                    className="w-24 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm font-extrabold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(serviceType === "feed" ? [5, 10, 15, 20] : [1, 3, 5]).map(
                      (q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setQuantity(q)}
                          className={cn(
                            "rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors",
                            quantity === q
                              ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                              : "bg-black/[0.06] text-[#424245] hover:bg-black/10 dark:bg-white/10 dark:text-zinc-300"
                          )}
                        >
                          {q}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                  Total Harga Custom (Opsional)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={customTotalOverride}
                  onChange={(e) => setCustomTotalOverride(e.target.value)}
                  placeholder={`Otomatis: ${formatRupiah(pricing.total)}`}
                  className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2 text-sm font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] dark:border-white/10 dark:bg-[#1C1C1C] dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={includeAddon}
                  onChange={(e) => setIncludeAddon(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-color)]"
                />
                <Film className="h-3.5 w-3.5 text-emerald-500" />
                <span>
                  Add-On Footage (+{formatRupiah(settings.price_addon_footage || 15000)})
                </span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] dark:border-white/10 dark:bg-[#1C1C1C] dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={useFastTrack}
                  onChange={(e) => setUseFastTrack(e.target.checked)}
                  className="h-4 w-4 rounded accent-amber-500"
                />
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>Fast Track ⚡</span>
              </label>
            </div>

            <div className="flex items-center justify-between border-t border-black/[0.06] pt-2.5 text-xs dark:border-white/10">
              <span className="text-[#6E6E73] dark:text-zinc-400">
                {quantity} {serviceType === "feed" ? "Slide" : "Story"} ×{" "}
                {formatRupiah(pricing.unitPrice)}
                {includeAddon ? ` + Add-On` : ""}
              </span>
              <span className="text-base font-black text-[#1D1D1F] dark:text-white">
                {formatRupiah(effectiveTotal)}
              </span>
            </div>
          </div>

          {/* 5. Initial Status, Target Deadline & Drive Link */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Status Pengerjaan
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                {ORDER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Target Selesai (Timeline)
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-9 pr-3 text-sm text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Link Bahan / Drive (Opsional)
              </label>
              <div className="relative">
                <FolderOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  type="text"
                  value={driveLink}
                  onChange={(e) => setDriveLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-2xl border border-black/10 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Catatan / Request Klien (Opsional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. tone moody warm, referensi gaya tertentu..."
                className="w-full resize-none rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-xs text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
                Catatan Internal Studio (Opsional)
              </label>
              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Catatan internal pengerjaan / kesepakatan khusus..."
                className="w-full resize-none rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-xs text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#222224] dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-black/[0.06] pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/12 dark:bg-[#222224] dark:text-zinc-200 dark:hover:bg-white/10"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Simpan Pesanan
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
