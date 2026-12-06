"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  Loader2,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Gift,
  Ticket,
  User,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { SelectedOrderPreset } from "@/components/sections/PricingSection";
import { calculateOrderPrice, OrderServiceType } from "@/lib/pricing";
import { calculateOrderPoints, WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import {
  CATEGORY_FOLLOWUP_FIELDS,
  CUSTOM_CONCEPT_VALUE,
  DESIGN_CONCEPT_OPTIONS,
  MemberPublic,
  PORTFOLIO_CATEGORY_GROUPS,
  PortfolioCategory,
} from "@/types/database";
import { buildWhatsAppUrl, cn, formatRupiah } from "@/lib/utils";

interface OrderFormModalProps {
  isOpen: boolean;
  selectedPreset: SelectedOrderPreset;
  member?: MemberPublic | null;
  initialVoucherCode?: string;
  initialCategory?: PortfolioCategory;
  onClose: () => void;
}

const QUICK_SLIDE_PRESETS = [5, 10, 15, 20];

export function OrderFormModal({
  isOpen,
  selectedPreset,
  member = null,
  initialVoucherCode = "",
  initialCategory,
  onClose,
}: OrderFormModalProps) {
  const { settings } = useSiteSettings();
  const [nama, setNama] = useState("");
  const [instagramUsername, setInstagramUsername] = useState("");
  const [tiktokUsername, setTiktokUsername] = useState("");
  const [momentCategory, setMomentCategory] =
    useState<PortfolioCategory>("Pendakian Gunung");
  const [momentDetails, setMomentDetails] = useState<Record<string, string>>(
    {}
  );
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
  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string>(
    initialVoucherCode
  );
  const [driveLink, setDriveLink] = useState("");
  const [catatan, setCatatan] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    orderCode: string;
    waUrl: string;
    pointsEarned: number;
  } | null>(null);

  const activeMemberVouchers = (member?.vouchers || []).filter(
    (v) => v.status === "active"
  );
  const selectedVoucher = activeMemberVouchers.find(
    (v) => v.code === selectedVoucherCode
  );

  useEffect(() => {
    setServiceType(selectedPreset.serviceType);
    setQuantity(selectedPreset.quantity);
    setQtyInput(String(selectedPreset.quantity));
    if (typeof selectedPreset.includeAddon === "boolean") {
      setIncludeAddon(selectedPreset.includeAddon);
    }
    if (isOpen) {
      setSubmittedInfo(null);
      setErrorMsg("");
      setSelectedVoucherCode(initialVoucherCode || "");
      if (initialCategory) {
        setMomentCategory(initialCategory);
        setMomentDetails({});
      }
      if (member) {
        setNama((prev) => prev || member.full_name);
        setInstagramUsername((prev) => prev || member.instagram_username);
        if (member.tiktok_username) {
          setTiktokUsername((prev) => prev || member.tiktok_username || "");
        }
      }
    }
  }, [selectedPreset, isOpen, member, initialVoucherCode, initialCategory]);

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

  const activeFollowupFields = CATEGORY_FOLLOWUP_FIELDS[momentCategory] || [];

  const handleCategoryChange = (nextCategory: PortfolioCategory) => {
    setMomentCategory(nextCategory);
    setMomentDetails({});
    setErrorMsg("");
  };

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
  const estimatedPoints = calculateOrderPoints(
    priceCalc.total,
    includeAddon,
    useFastTrack,
    member?.lifetime_points || 0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!nama.trim()) {
      setErrorMsg(
        "Yuk isi nama lengkap kamu dulu supaya Mindaooo bisa menyapa dengan akrab."
      );
      return;
    }
    if (!instagramUsername.trim()) {
      setErrorMsg(
        "Mohon isi username akun Instagram kamu agar kami bisa menyesuaikan gaya feed-nya."
      );
      return;
    }

    // Validate required dynamic follow-up fields for the selected category
    for (const field of activeFollowupFields) {
      if (field.required && !(momentDetails[field.key] || "").trim()) {
        setErrorMsg(
          `Mohon lengkapi kolom "${field.label}" untuk kategori ${momentCategory} ya.`
        );
        return;
      }
    }

    if (designConcept === CUSTOM_CONCEPT_VALUE && !customConcept.trim()) {
      setErrorMsg(
        "Yuk tuliskan konsep desain yang kamu inginkan di kolom konsep custom."
      );
      return;
    }

    setErrorMsg("");
    setSubmitting(true);

    const formatHandle = (val: string) => {
      const cleaned = val.trim();
      if (!cleaned) return "-";
      return cleaned.startsWith("@") ? cleaned : `@${cleaned}`;
    };

    const cleanedMomentDetails: Record<string, string> = {};
    for (const field of activeFollowupFields) {
      const val = (momentDetails[field.key] || "").trim();
      if (val) cleanedMomentDetails[field.key] = val;
    }

    const conceptDisplay =
      designConcept === CUSTOM_CONCEPT_VALUE
        ? `Custom: ${customConcept.trim()}`
        : designConcept;

    let orderCode = `DF-${Date.now().toString().slice(-6)}`;
    let savedPointsEarned = member ? estimatedPoints : 0;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: nama.trim(),
          instagram_username: instagramUsername.trim(),
          tiktok_username: tiktokUsername.trim() || null,
          moment_category: momentCategory,
          moment_details: cleanedMomentDetails,
          design_concept: conceptDisplay,
          service_type: serviceType,
          quantity: clampedQty,
          unit_price: priceCalc.unitPrice,
          include_addon: includeAddon,
          addon_price: includeAddon ? priceCalc.addonPrice : 0,
          use_fast_track: useFastTrack,
          estimated_total: priceCalc.total,
          drive_link: driveLink.trim() || null,
          notes: catatan.trim() || null,
          voucher_code: selectedVoucher?.code || null,
        }),
      });
      if (res.ok) {
        const saved = (await res.json()) as {
          order_code?: string;
          points_earned?: number;
        };
        if (saved.order_code) orderCode = saved.order_code;
        if (typeof saved.points_earned === "number") {
          savedPointsEarned = saved.points_earned;
        }
      }
    } catch {
      // Even if offline, proceed to WhatsApp gracefully
    }

    const unitLabel = serviceType === "feed" ? "Slide" : "Story";
    const serviceLabel =
      serviceType === "feed"
        ? `Feed Carousel (${clampedQty} Slide, ${priceCalc.tierLabel})`
        : `Instastory (${clampedQty} Story)`;

    const detailLines = Object.entries(cleanedMomentDetails).map(
      ([k, v]) => `  - ${k}: ${v}`
    );

    const voucherLine = selectedVoucher
      ? [
          `• Voucher Member Dipakai: ${selectedVoucher.code} (${selectedVoucher.title})`,
        ]
      : [];

    const memberLine = member
      ? [
          `• Status Akun: Member ALAMDA CREACTIVE STUDIO (${member.member_code} · Estimasi +${savedPointsEarned} Poin)`,
        ]
      : [];

    const message = [
      `Halo Mindaooo (${settings.brand_name || "ALAMDA CREACTIVE STUDIO"})!`,
      `Saya mau order desain (Kode: ${orderCode}):`,
      ``,
      `• Nama Lengkap: ${nama.trim()}`,
      `• Akun Instagram: ${formatHandle(instagramUsername)}`,
      `• Akun TikTok: ${formatHandle(tiktokUsername)}`,
      ...memberLine,
      `• Tema Desain: ${momentCategory}`,
      ...detailLines,
      `• Tema & Konsep Desain: ${conceptDisplay}`,
      `• Layanan: ${serviceLabel}`,
      `• Tarif Satuan: ${formatRupiah(priceCalc.unitPrice)} / ${unitLabel.toLowerCase()}`,
      `• Add-On Footage Color Grading (+${formatRupiah(settings.price_addon_footage || 15000)} flat): ${
        includeAddon ? "Ya, tambahkan" : "Tidak"
      }`,
      `• Kecepatan Pengerjaan: ${
        useFastTrack
          ? "Fast Track (Prioritas pengerjaan cepat, mohon info biaya prioritasnya)"
          : "Reguler (Menyesuaikan antrean studio)"
      }`,
      ...voucherLine,
      `• Estimasi Total: ${formatRupiah(priceCalc.total)}${
        selectedVoucher ? ` (sebelum potongan voucher ${selectedVoucher.code})` : ""
      }${useFastTrack ? " (+ Fast Track sesuai konfirmasi admin)" : ""}`,
      `• Link Google Drive Foto: ${driveLink.trim() || "(Menyusul via chat)"}`,
      `• Catatan / Referensi: ${catatan.trim() || "-"}`,
      ``,
      `Saya siap kirim foto untuk mulai proses desain (Tanpa DP, bayar setelah desain disetujui).`,
    ].join("\n");

    const waUrl = buildWhatsAppUrl(settings.whatsapp_number, message);
    setSubmittedInfo({
      orderCode,
      waUrl,
      pointsEarned: savedPointsEarned,
    });
    setSubmitting(false);

    window.open(waUrl, "_blank", "noopener,noreferrer");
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
            className="fixed inset-0 bg-black/55 backdrop-blur-md dark:bg-[#0E0E0E]/75"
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
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] bg-white/55 px-5 py-4 backdrop-blur-xl dark:border-white/12 dark:bg-[#1E1E20]/65 sm:px-7 sm:py-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Tanpa DP · Bayar Setelah ACC</span>
                </div>
                <h2
                  id="order-modal-title"
                  className="mt-1.5 text-lg font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-xl"
                >
                  Form Order &amp; Kalkulator Harga
                </h2>
                <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-slate-400">
                  Data otomatis tercatat rapi di sistem studio &amp; langsung
                  terhubung ke WhatsApp.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form order"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 dark:border-white/12 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              {/* Member Loyalty Status OR Optional Guest Reminder */}
              {member ? (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs dark:bg-sky-500/15">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-white">
                      <User className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-bold text-[#1D1D1F] dark:text-white">
                        {member.full_name} · Saldo {member.points_balance} Poin
                      </p>
                      <p className="text-[11px] text-sky-800 dark:text-sky-200">
                        Estimasi <strong>+{estimatedPoints} Poin</strong> masuk
                        otomatis saat order ini selesai!
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/member"
                    onClick={onClose}
                    className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#1D1D1F] hover:bg-white dark:bg-white/10 dark:text-sky-200"
                  >
                    Tukar Poin →
                  </Link>
                </div>
              ) : (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.08] bg-white/80 px-4 py-3 text-xs dark:border-white/12 dark:bg-[#222224]/80">
                  <div className="flex items-center gap-2 text-[#424245] dark:text-slate-300">
                    <Gift className="h-4 w-4 shrink-0 text-sky-500" />
                    <span>
                      <strong>Bisa order langsung tanpa daftar.</strong> Atau
                      daftar Member untuk dapat{" "}
                      <strong>+{WELCOME_BONUS_POINTS} Poin</strong> &amp;{" "}
                      <strong>+{estimatedPoints} Poin</strong> dari order ini.
                    </span>
                  </div>
                  <Link
                    href="/login?tab=register"
                    onClick={onClose}
                    className="shrink-0 font-bold hover:underline"
                    style={{ color: "var(--accent-color)" }}
                  >
                    Masuk / Daftar →
                  </Link>
                </div>
              )}

              {submittedInfo && (
                <div className="mb-5 rounded-3xl border border-emerald-500/30 bg-emerald-50/90 p-4 dark:bg-emerald-500/15">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="flex-1">
                      <p className="text-sm font-extrabold text-emerald-950 dark:text-emerald-200">
                        Order Tercatat! Kode: {submittedInfo.orderCode}
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300/90">
                        Data pesananmu sudah masuk ke sistem ALAMDA CREACTIVE STUDIO
                        {submittedInfo.pointsEarned > 0
                          ? ` (+${submittedInfo.pointsEarned} Poin akan masuk otomatis saat order selesai)`
                          : ""}
                        . Jika tab WhatsApp belum terbuka otomatis, klik tombol
                        di bawah ini:
                      </p>
                      <a
                        href={submittedInfo.waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Lanjut Chat WhatsApp Mindaooo
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <form
                id="daofeed-order-form"
                onSubmit={handleSubmit}
                className="space-y-5"
              >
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
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-sky-400/50"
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
                        className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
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
                        className="w-full rounded-2xl border border-black/10 bg-white py-3 pl-10 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:ring-4 focus:ring-black/[0.05] dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1D1D1F] dark:text-slate-100">
                    4. Pilih Tema Desain <span className="text-rose-500">*</span>
                  </label>

                  <div className="space-y-3 rounded-2xl border border-black/[0.08] bg-[#F5F5F7]/70 p-3.5 dark:border-white/10 dark:bg-[#1C1C1C]">
                    {PORTFOLIO_CATEGORY_GROUPS.map((groupBlock) => (
                      <div key={groupBlock.group}>
                        <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                          {groupBlock.group}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {groupBlock.items.map((opt) => {
                            const active = momentCategory === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleCategoryChange(opt.value)}
                                title={opt.hint}
                                className={cn(
                                  "cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                                  active
                                    ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1D1D1F]"
                                    : "border border-black/[0.08] bg-white text-[#424245] hover:border-black/20 hover:text-[#1D1D1F] dark:border-white/10 dark:bg-[#262629] dark:text-zinc-300 dark:hover:border-white/25 dark:hover:text-white"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <p className="border-t border-black/[0.06] pt-2.5 text-[11px] leading-relaxed text-[#6E6E73] dark:border-white/[0.08] dark:text-zinc-400">
                      Tema kamu belum tercantum di atas? Pilih{" "}
                      <button
                        type="button"
                        onClick={() => handleCategoryChange("Lainnya")}
                        className="cursor-pointer font-semibold text-[#1D1D1F] underline decoration-black/25 underline-offset-2 dark:text-white dark:decoration-white/30"
                      >
                        Lainnya
                      </button>{" "}
                      ya, tetap bisa kami desain sesuai kebutuhanmu.
                    </p>
                  </div>

                  {/* Dynamic Category-Specific Detail Fields */}
                  <motion.div
                    key={momentCategory}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    className="mt-3 space-y-3 rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-[#222224]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1D1D1F] dark:text-white">
                      <span>Detail Tema: {momentCategory}</span>
                      <span className="text-[11px] font-normal text-[#6E6E73] dark:text-zinc-400">
                        Membantu desainer memahami ceritamu
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {activeFollowupFields.map((field, idx) => {
                        const isFullWidth =
                          activeFollowupFields.length === 3 && idx === 2;
                        return (
                          <div
                            key={field.key}
                            className={cn(isFullWidth && "sm:col-span-2")}
                          >
                            <label
                              htmlFor={`detail-${field.key}`}
                              className="mb-1 block text-xs font-semibold text-[#1D1D1F] dark:text-slate-200"
                            >
                              {field.label}{" "}
                              {field.required && (
                                <span className="text-rose-500">*</span>
                              )}
                            </label>
                            <input
                              id={`detail-${field.key}`}
                              type="text"
                              required={Boolean(field.required)}
                              value={momentDetails[field.key] || ""}
                              onChange={(e) =>
                                setMomentDetails((prev) => ({
                                  ...prev,
                                  [field.key]: e.target.value,
                                }))
                              }
                              placeholder={field.placeholder}
                              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-xs text-[#1D1D1F] outline-none transition-all focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500 sm:text-sm"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                </div>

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
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white"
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
                      className="mt-2.5 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
                    />
                  )}
                </div>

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
                          : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.03] dark:border-white/12 dark:bg-[#222224] dark:text-slate-200 dark:hover:bg-white/10"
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
                          : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.03] dark:border-white/12 dark:bg-[#222224] dark:text-slate-200 dark:hover:bg-white/10"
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
                                  ? "border-transparent bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1C1C1C]"
                                  : "border-black/10 bg-white text-[#1D1D1F] hover:bg-black/[0.04] dark:border-white/12 dark:bg-[#222224] dark:text-slate-200 dark:hover:bg-white/10"
                              )}
                            >
                              <span className="text-xs font-extrabold sm:text-sm">
                                {preset} Slide
                              </span>
                              <span
                                className={cn(
                                  "mt-0.5 text-[10px] font-semibold",
                                  active
                                    ? "text-emerald-300 dark:text-emerald-700"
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

                  <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-2.5 dark:border-white/12 dark:bg-[#222224]">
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
                          className="w-16 rounded-xl border border-black/10 bg-[#FBFBFD] py-1 text-center text-lg font-black text-[#1D1D1F] outline-none focus:border-black/30 focus:bg-white dark:border-sky-200/20 dark:bg-[#242426] dark:text-white"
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
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-black/[0.08] bg-white p-3.5 transition-colors hover:bg-[#F5F5F7]/70 dark:border-white/12 dark:bg-[#222224] dark:hover:bg-[#16223D]">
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
                        Opsional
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

                {/* Optional Member Voucher Picker */}
                {member && activeMemberVouchers.length > 0 && (
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] p-4">
                    <label
                      htmlFor="modal-order-voucher"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-200"
                    >
                      <Ticket className="h-4 w-4" />
                      Gunakan Voucher Hadiah Poin Kamu (Opsional)
                    </label>
                    <select
                      id="modal-order-voucher"
                      value={selectedVoucherCode}
                      onChange={(e) => setSelectedVoucherCode(e.target.value)}
                      className="w-full rounded-xl border border-emerald-500/25 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1D1D1F] outline-none dark:bg-[#222224] dark:text-white"
                    >
                      <option value="">
                        Tidak pakai voucher (simpan untuk nanti)
                      </option>
                      {activeMemberVouchers.map((v) => (
                        <option key={v.code} value={v.code}>
                          {v.code} · {v.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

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
                    className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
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
                    className="w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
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
            <div className="border-t border-black/[0.06] bg-white/65 px-5 py-4 backdrop-blur-xl dark:border-white/12 dark:bg-[#1E1E20]/70 sm:px-7">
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
                        + Fast Track
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Revisi Tanpa Batas
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="daofeed-order-form"
                  disabled={submitting}
                  className="liquid-glass-btn-primary inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan Order...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Kirim ke WhatsApp
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
