"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Send,
  Minus,
  Plus,
  Film,
  Layers,
  Smartphone,
  Instagram,
  Music2,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { SelectedOrderPreset } from "@/components/sections/PricingSection";
import { calculateOrderPrice, OrderServiceType } from "@/lib/pricing";
import {
  CUSTOM_CONCEPT_VALUE,
  DESIGN_CONCEPT_OPTIONS,
  getCategoryEmoji,
  PORTFOLIO_CATEGORY_OPTIONS,
  PortfolioCategory,
} from "@/types/database";
import { buildWhatsAppUrl, cn, formatRupiah } from "@/lib/utils";

interface OrderFormModalProps {
  isOpen: boolean;
  selectedPreset: SelectedOrderPreset;
  onClose: () => void;
}

const QUICK_SLIDE_PRESETS = [5, 10, 15, 20];

export function OrderFormModal({
  isOpen,
  selectedPreset,
  onClose,
}: OrderFormModalProps) {
  const { settings } = useSiteSettings();
  const [nama, setNama] = useState("");
  const [instagramUsername, setInstagramUsername] = useState("");
  const [tiktokUsername, setTiktokUsername] = useState("");
  const [momentCategory, setMomentCategory] =
    useState<PortfolioCategory>("Pendakian Gunung");
  const [customMoment, setCustomMoment] = useState("");
  const [designConcept, setDesignConcept] = useState<string>(
    DESIGN_CONCEPT_OPTIONS[0].value
  );
  const [customConcept, setCustomConcept] = useState("");
  const [serviceType, setServiceType] = useState<OrderServiceType>(
    selectedPreset.serviceType
  );
  const [quantity, setQuantity] = useState<number>(selectedPreset.quantity);
  const [qtyInput, setQtyInput] = useState<string>(
    String(selectedPreset.quantity)
  );
  const [includeAddon, setIncludeAddon] = useState<boolean>(
    Boolean(selectedPreset.includeAddon)
  );
  const [useFastTrack, setUseFastTrack] = useState<boolean>(false);
  const [driveLink, setDriveLink] = useState("");
  const [catatan, setCatatan] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setServiceType(selectedPreset.serviceType);
    setQuantity(selectedPreset.quantity);
    setQtyInput(String(selectedPreset.quantity));
    if (typeof selectedPreset.includeAddon === "boolean") {
      setIncludeAddon(selectedPreset.includeAddon);
    }
  }, [selectedPreset, isOpen]);

  // Lock page scroll & allow Escape key to close while pop-up is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const maxQty = serviceType === "feed" ? 50 : 20;
  const setSyncedQuantity = (val: number) => {
    const next = Math.max(1, Math.min(maxQty, val));
    setQuantity(next);
    setQtyInput(String(next));
  };
  const clampedQty = Math.max(1, Math.min(maxQty, quantity || 1));
  const isCustomQty =
    serviceType === "feed" && !QUICK_SLIDE_PRESETS.includes(clampedQty);
  const priceCalc = calculateOrderPrice(
    serviceType,
    clampedQty,
    includeAddon,
    settings
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setErrorMsg(
        "Yuk isi nama lengkap kamu dulu supaya admin Daooo bisa menyapa dengan akrab."
      );
      return;
    }
    if (!instagramUsername.trim()) {
      setErrorMsg(
        "Mohon isi username akun Instagram kamu agar kami bisa menyesuaikan gaya feed-nya."
      );
      return;
    }
    if (designConcept === CUSTOM_CONCEPT_VALUE && !customConcept.trim()) {
      setErrorMsg(
        "Yuk tuliskan konsep desain yang kamu inginkan di kolom konsep custom."
      );
      return;
    }
    setErrorMsg("");

    const formatHandle = (val: string) => {
      const cleaned = val.trim();
      if (!cleaned) return "-";
      return cleaned.startsWith("@") ? cleaned : `@${cleaned}`;
    };

    const momentEmoji = getCategoryEmoji(momentCategory);
    const momentDisplay =
      momentCategory === "Other (Lainnya)" && customMoment.trim()
        ? `${momentEmoji} Other (${customMoment.trim()})`
        : `${momentEmoji} ${momentCategory}`;

    const conceptDisplay =
      designConcept === CUSTOM_CONCEPT_VALUE
        ? `✍️ Custom: ${customConcept.trim()}`
        : designConcept;

    const unitLabel = serviceType === "feed" ? "Slide" : "Story";
    const serviceLabel =
      serviceType === "feed"
        ? `Feed Carousel (${clampedQty} Slide — ${priceCalc.tierLabel})`
        : `Instastory Kekinian (${clampedQty} Story)`;

    const message = [
      `Halo Admin ${settings.brand_name || "DaoFeed"} (Daooo)! ✨`,
      `Saya mau order desain premium:`,
      ``,
      `• Nama Lengkap: ${nama.trim()}`,
      `• Akun Instagram: ${formatHandle(instagramUsername)}`,
      `• Akun TikTok: ${formatHandle(tiktokUsername)}`,
      `• Kategori Momen / Acara: ${momentDisplay}`,
      `• Tema & Konsep Desain: ${conceptDisplay}`,
      `• Layanan: ${serviceLabel}`,
      `• Tarif Satuan: ${formatRupiah(priceCalc.unitPrice)} / ${unitLabel.toLowerCase()}`,
      `• Add-On Footage Color Grading (+${formatRupiah(settings.price_addon_footage || 15000)} flat): ${
        includeAddon ? "Ya, tambahkan ✨" : "Tidak"
      }`,
      `• Kecepatan Pengerjaan: ${
        useFastTrack
          ? "⚡ Fast Track (Prioritas Pengerjaan Cepat — mohon info biaya prioritasnya)"
          : "Reguler (Menyesuaikan antrean studio)"
      }`,
      `• Estimasi Total: ${formatRupiah(priceCalc.total)}${
        useFastTrack ? " (+ Fast Track sesuai konfirmasi admin)" : ""
      }`,
      `• Link Google Drive Foto: ${driveLink.trim() || "(Menyusul via chat)"}`,
      `• Catatan / Referensi: ${catatan.trim() || "-"}`,
      ``,
      `Saya siap kirim foto untuk mulai proses desain (Tanpa DP — bayar setelah desain disetujui ya!) 🚀`,
    ].join("\n");

    const url = buildWhatsAppUrl(settings.whatsapp_number, message);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-modal-title"
        >
          {/* Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-md dark:bg-[#050A15]/75"
          />

          {/* Modal Shell */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-modal relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[32px] sm:rounded-[32px]"
          >
            {/* Sticky Liquid Glass Header */}
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] bg-white/55 px-5 py-4 backdrop-blur-xl dark:border-sky-200/15 dark:bg-[#0F1A32]/65 sm:px-7 sm:py-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Tanpa DP · Bayar Setelah ACC</span>
                </div>
                <h2
                  id="order-modal-title"
                  className="mt-1.5 text-lg font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-xl"
                >
                  Form Order &amp; Kalkulator Harga 🚀
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-slate-400">
                  Hitung estimasi otomatis &amp; kirim detail order langsung ke
                  WhatsApp Admin Daooo.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form order"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 dark:border-sky-200/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              <form id="daofeed-order-form" onSubmit={handleSubmit} className="space-y-5">
                {/* 1. Nama Lengkap */}
                <div>
                  <label
                    htmlFor="modal-order-nama"
                    className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                  >
                    1. Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="modal-order-nama"
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-sky-400/50"
                  />
                </div>

                {/* 2 & 3. Username Akun Instagram & TikTok */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="modal-order-ig"
                      className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                    >
                      2. Username Instagram{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                      <input
                        id="modal-order-ig"
                        type="text"
                        required
                        value={instagramUsername}
                        onChange={(e) => setInstagramUsername(e.target.value)}
                        placeholder="@username_ig"
                        className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-order-tiktok"
                      className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                    >
                      3. Username TikTok
                    </label>
                    <div className="relative">
                      <Music2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D1D1F] dark:text-slate-300" />
                      <input
                        id="modal-order-tiktok"
                        type="text"
                        value={tiktokUsername}
                        onChange={(e) => setTiktokUsername(e.target.value)}
                        placeholder="@username_tiktok"
                        className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Kategori Momen / Acara * */}
                <div>
                  <label
                    htmlFor="modal-order-moment"
                    className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                  >
                    4. Kategori Momen / Acara{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="modal-order-moment"
                    required
                    value={momentCategory}
                    onChange={(e) =>
                      setMomentCategory(e.target.value as PortfolioCategory)
                    }
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white"
                  >
                    {PORTFOLIO_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.emoji} {opt.label}
                      </option>
                    ))}
                  </select>

                  {momentCategory === "Other (Lainnya)" && (
                    <input
                      type="text"
                      value={customMoment}
                      onChange={(e) => setCustomMoment(e.target.value)}
                      placeholder="Tulis jenis momen / acara kamu (mis. Liburan Keluarga, Katalog Produk)..."
                      className="mt-2.5 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                    />
                  )}
                </div>

                {/* 5. Tema & Konsep Desain yang Diinginkan * */}
                <div>
                  <label
                    htmlFor="modal-order-concept"
                    className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                  >
                    5. Tema &amp; Konsep Desain yang Diinginkan{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="modal-order-concept"
                    required
                    value={designConcept}
                    onChange={(e) => setDesignConcept(e.target.value)}
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white"
                  >
                    {DESIGN_CONCEPT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.number === "✍️"
                          ? `${opt.number} ${opt.value}`
                          : `${opt.number}. ${opt.value}`}
                      </option>
                    ))}
                  </select>

                  {designConcept === CUSTOM_CONCEPT_VALUE && (
                    <input
                      type="text"
                      required
                      value={customConcept}
                      onChange={(e) => setCustomConcept(e.target.value)}
                      placeholder="Tulis konsep desain yang kamu inginkan (mis. Clean pastel estetik, Vintage film grain)..."
                      className="mt-2.5 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                    />
                  )}
                </div>

                {/* 6. Jenis Layanan */}
                <div>
                  <span className="mb-2 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100">
                    6. Jenis Layanan
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setServiceType("feed");
                        if (quantity < 1) setSyncedQuantity(10);
                      }}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition-all sm:text-sm",
                        serviceType === "feed"
                          ? "border-transparent text-white shadow-sm"
                          : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.03] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-slate-200 dark:hover:bg-white/10"
                      )}
                      style={
                        serviceType === "feed"
                          ? { backgroundColor: "var(--accent-color)" }
                          : undefined
                      }
                    >
                      <Layers className="h-4 w-4" />
                      Feed Carousel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setServiceType("instastory");
                        if (quantity > 20) setSyncedQuantity(3);
                      }}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition-all sm:text-sm",
                        serviceType === "instastory"
                          ? "border-transparent text-white shadow-sm"
                          : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.03] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-slate-200 dark:hover:bg-white/10"
                      )}
                      style={
                        serviceType === "instastory"
                          ? { backgroundColor: "var(--accent-color)" }
                          : undefined
                      }
                    >
                      <Smartphone className="h-4 w-4" />
                      Instastory ({formatRupiah(settings.price_instastory || 15000)})
                    </button>
                  </div>
                </div>

                {/* Jumlah Slide / Story + Rekomendasi 5 / 10 / 15 / 20 */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1D1D1F] dark:text-slate-100">
                      {serviceType === "feed"
                        ? "Jumlah Slide Carousel"
                        : "Jumlah Instastory"}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-color)",
                      }}
                    >
                      {formatRupiah(priceCalc.unitPrice)} /{" "}
                      {serviceType === "feed" ? "slide" : "story"}
                    </span>
                  </div>

                  {serviceType === "feed" && (
                    <div className="mb-3">
                      <p className="mb-1.5 text-[11px] font-medium text-[#86868B] dark:text-slate-400">
                        Rekomendasi Jumlah Slide (atau atur custom di bawah):
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {QUICK_SLIDE_PRESETS.map((preset) => {
                          const active = clampedQty === preset;
                          const presetRate = calculateOrderPrice(
                            "feed",
                            preset,
                            false,
                            settings
                          );
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setSyncedQuantity(preset)}
                              className={cn(
                                "flex flex-col items-center rounded-2xl border py-2 text-center transition-all",
                                active
                                  ? "border-transparent bg-[#1D1D1F] text-white shadow-sm dark:bg-sky-400 dark:text-[#081020]"
                                  : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.04] dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-slate-200 dark:hover:bg-white/10"
                              )}
                            >
                              <span className="text-xs font-extrabold sm:text-sm">
                                {preset} Slide {preset === 10 ? "🔥" : ""}
                              </span>
                              <span
                                className={cn(
                                  "mt-0.5 text-[10px] font-semibold",
                                  active
                                    ? "text-emerald-300 dark:text-[#081020]/80"
                                    : "text-[#86868B] dark:text-slate-400"
                                )}
                              >
                                {formatRupiah(presetRate.unitPrice)}/sl
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-2.5 dark:border-sky-200/15 dark:bg-[#0E1629]">
                    <button
                      type="button"
                      onClick={() => setSyncedQuantity(clampedQty - 1)}
                      disabled={clampedQty <= 1}
                      aria-label="Kurangi jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 disabled:opacity-35 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <div className="flex flex-col items-center text-center">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={maxQty}
                          value={qtyInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setQtyInput(raw);
                            const parsed = parseInt(raw, 10);
                            if (!Number.isNaN(parsed) && parsed >= 1) {
                              setQuantity(Math.min(maxQty, parsed));
                            }
                          }}
                          onBlur={() => setSyncedQuantity(quantity)}
                          aria-label="Input custom jumlah slide"
                          className="w-16 rounded-xl border border-black/10 bg-[#FBFBFD] py-1 text-center text-lg font-black text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-sky-200/20 dark:bg-[#131D33] dark:text-white"
                        />
                        <span className="text-sm font-semibold text-[#6E6E73] dark:text-slate-300">
                          {serviceType === "feed" ? "Slide" : "Story"}
                        </span>
                        {isCustomQty && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: "var(--accent-soft)",
                              color: "var(--accent-color)",
                            }}
                          >
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-[#86868B] dark:text-slate-400">
                        {priceCalc.tierLabel} · Ketik angka untuk jumlah custom
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSyncedQuantity(clampedQty + 1)}
                      disabled={clampedQty >= maxQty}
                      aria-label="Tambah jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 disabled:opacity-35 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Optional Add-On Premium Toggle */}
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-black/[0.08] bg-white p-3.5 transition-colors hover:bg-[#F5F5F7]/70 dark:border-sky-200/15 dark:bg-[#0E1629] dark:hover:bg-[#16223D]">
                  <input
                    type="checkbox"
                    checked={includeAddon}
                    onChange={(e) => setIncludeAddon(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-[#0071E3]"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D1D1F] dark:text-white">
                        <Film className="h-4 w-4 text-amber-500" />
                        Add-On Footage Foto Color Grading
                      </span>
                      <span
                        className="text-xs font-extrabold"
                        style={{ color: "var(--accent-color)" }}
                      >
                        +{formatRupiah(settings.price_addon_footage || 15000)} Flat
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6E6E73] dark:text-slate-400">
                      Dapatkan semua file foto mentahmu yang sudah di-color
                      grading (Flat Fee untuk semua foto).
                    </p>
                  </div>
                </label>

                {/* Optional Fast Track Toggle */}
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-50/50 p-3.5 transition-colors hover:bg-amber-50/90 dark:border-amber-400/25 dark:bg-amber-500/[0.08] dark:hover:bg-amber-500/[0.12]">
                  <input
                    type="checkbox"
                    checked={useFastTrack}
                    onChange={(e) => setUseFastTrack(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-amber-500"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D1D1F] dark:text-white">
                        <Zap className="h-4 w-4 text-amber-500" />
                        Layanan Fast Track (Pengerjaan Prioritas)
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:bg-amber-400/20 dark:text-amber-300">
                        Opsional ⚡
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6E6E73] dark:text-slate-300">
                      Estimasi reguler menyesuaikan antrean. Aktifkan{" "}
                      <strong className="text-[#1D1D1F] dark:text-white">
                        Fast Track
                      </strong>{" "}
                      untuk pengerjaan lebih cepat (biaya prioritas dikonfirmasi
                      admin).
                    </p>
                  </div>
                </label>

                {/* Google Drive Link */}
                <div>
                  <label
                    htmlFor="modal-order-drive"
                    className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                  >
                    Link Google Drive Foto
                  </label>
                  <input
                    id="modal-order-drive"
                    type="url"
                    value={driveLink}
                    onChange={(e) => setDriveLink(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                  />
                  <p className="mt-1 text-xs text-[#86868B] dark:text-slate-400">
                    Pastikan akses folder di-set ke “Siapa saja yang memiliki
                    link”. Boleh dikosongkan jika kirim foto langsung di WA.
                  </p>
                </div>

                {/* Catatan */}
                <div>
                  <label
                    htmlFor="modal-order-catatan"
                    className="mb-1.5 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100"
                  >
                    Catatan / Referensi Tambahan
                  </label>
                  <textarea
                    id="modal-order-catatan"
                    rows={2}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Misal: Minta nuansa warm cinematic, sertakan tanggal acara atau teks kutipan di slide pembuka..."
                    className="w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>

                {errorMsg && (
                  <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                    {errorMsg}
                  </p>
                )}
              </form>
            </div>

            {/* Sticky Bottom Liquid Glass Price Summary & Submit Bar */}
            <div className="border-t border-black/[0.06] bg-white/65 px-5 py-4 backdrop-blur-xl dark:border-sky-200/15 dark:bg-[#0F1A32]/70 sm:px-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-medium text-[#6E6E73] dark:text-slate-400">
                    Estimasi Total ({clampedQty}{" "}
                    {serviceType === "feed" ? "Slide" : "Story"} ×{" "}
                    {formatRupiah(priceCalc.unitPrice)}
                    {includeAddon
                      ? ` + Add-On ${formatRupiah(priceCalc.addonPrice)}`
                      : ""}
                    {useFastTrack ? " + Fast Track" : ""})
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
                    <span className="text-xl font-black tracking-tight text-[#1D1D1F] dark:text-white sm:text-2xl">
                      {formatRupiah(priceCalc.total)}
                    </span>
                    {useFastTrack && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                        + Fast Track ⚡
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Revisi Tanpa Batas 💖
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="daofeed-order-form"
                  className="liquid-glass-btn-primary inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white transition-all hover:scale-[1.01] active:scale-[0.98] sm:w-auto"
                >
                  <Send className="h-4 w-4" />
                  Kirim ke WhatsApp ✨
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
