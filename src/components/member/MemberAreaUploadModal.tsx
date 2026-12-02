"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Upload,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Sparkles,
  Instagram,
  ImagePlus,
} from "lucide-react";
import {
  ClientOrder,
  MemberPublic,
  MemberShowcasePost,
  PORTFOLIO_CATEGORY_GROUPS,
  PortfolioCategory,
  PortfolioMediaType,
} from "@/types/database";
import { PORTFOLIO_UPLOAD_BONUS_POINTS } from "@/lib/loyalty";
import { cn } from "@/lib/utils";

interface MemberAreaUploadModalProps {
  isOpen: boolean;
  orders: ClientOrder[];
  uploadedOrderCodes: string[];
  initialOrderCode?: string;
  memberHandle?: string;
  onClose: () => void;
  onSaved: (result: {
    post: MemberShowcasePost;
    member?: MemberPublic;
    pointsAwarded?: number;
  }) => void;
}

function buildSuggestedTitle(order: ClientOrder): string {
  const details = Object.values(order.moment_details || {}).filter(Boolean);
  if (details.length >= 2) return `${details[0]} · ${details[1]}`;
  if (details.length === 1) return `${order.moment_category}: ${details[0]}`;
  return `${order.moment_category} · ALAMDA CREACTIVE STUDIO`;
}

export function MemberAreaUploadModal({
  isOpen,
  orders,
  uploadedOrderCodes,
  initialOrderCode = "",
  memberHandle = "",
  onClose,
  onSaved,
}: MemberAreaUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const eligibleOrders = orders.filter((o) => o.status !== "dibatalkan");

  const [orderCode, setOrderCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<PortfolioCategory>("Pendakian Gunung");
  const [mediaType, setMediaType] = useState<PortfolioMediaType>("feed");
  const [caption, setCaption] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [slides, setSlides] = useState<string[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");

    const defaultOrder =
      eligibleOrders.find((o) => o.order_code === initialOrderCode) ||
      eligibleOrders.find((o) => !uploadedOrderCodes.includes(o.order_code)) ||
      eligibleOrders[0];

    if (defaultOrder) {
      setOrderCode(defaultOrder.order_code);
      setTitle(buildSuggestedTitle(defaultOrder));
      setCategory(defaultOrder.moment_category);
      setMediaType(defaultOrder.service_type);
    } else {
      setOrderCode("");
      setTitle("");
      setCategory("Pendakian Gunung");
      setMediaType("feed");
    }

    setCaption("");
    const cleanHandle = memberHandle.replace(/^@+/, "");
    setInstagramUrl(cleanHandle ? `https://instagram.com/${cleanHandle}` : "");
    setSlides([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialOrderCode]);

  if (!isOpen) return null;

  const willEarnBonus =
    Boolean(orderCode) && !uploadedOrderCodes.includes(orderCode);

  const handleSelectOrder = (nextCode: string) => {
    setOrderCode(nextCode);
    const matched = eligibleOrders.find((o) => o.order_code === nextCode);
    if (matched) {
      setTitle(buildSuggestedTitle(matched));
      setCategory(matched.moment_category);
      setMediaType(matched.service_type);
    }
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    e.target.value = "";
    if (!fileList || fileList.length === 0) return;

    setError("");
    setUploadingFiles(true);
    const uploaded: string[] = [];

    try {
      const files = Array.from(fileList).slice(0, 20 - slides.length);
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!f.type.startsWith("image/")) continue;
        const fd = new FormData();
        fd.append("file", f);
        fd.append("index", String(slides.length + i + 1));

        const res = await fetch("/api/member-area/upload", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          url?: string;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.url) {
          throw new Error(data.error || "Gagal mengupload gambar slide.");
        }
        uploaded.push(data.url);
      }

      if (uploaded.length > 0) {
        setSlides((prev) => [...prev, ...uploaded]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengupload slide gambar."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeSlide = (idx: number) => {
    setSlides((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (slides.length === 0) {
      setError("Upload minimal 1 slide hasil desain terlebih dahulu.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/member-area", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_code: orderCode,
          title: title.trim(),
          category,
          media_type: mediaType,
          caption: caption.trim(),
          instagram_url: instagramUrl.trim() || undefined,
          slides,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        post?: MemberShowcasePost;
        member?: MemberPublic;
        points_awarded?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.post) {
        setError(data.error || "Gagal mempublikasikan karya ke Member Area.");
        return;
      }

      onSaved({
        post: data.post,
        member: data.member,
        pointsAwarded: data.points_awarded || 0,
      });
    } catch {
      setError("Terjadi kesalahan koneksi saat mengupload karya.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="liquid-glass-modal relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[32px] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition-colors hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/10 dark:text-slate-300 dark:hover:text-white sm:h-9 sm:w-9"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
            Khusus Member Area · Bonus +{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin
          </p>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-2xl">
            Upload Hasil Desain Orderanmu ke Member Area
          </h2>
          <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-400">
            Pamerkan hasil desain orderanmu dari{" "}
            <strong>ALAMDA CREACTIVE STUDIO</strong> di halaman komunitas{" "}
            <strong>Member Area</strong> &amp; klaim bonus poin loyalitas!
            (Portofolio resmi studio tetap terpisah dan dikelola oleh tim
            studio.)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Order Picker */}
          <div>
            <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
              Pilih Order yang Hasil Desainnya Ingin Diupload{" "}
              <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={orderCode}
              onChange={(e) => handleSelectOrder(e.target.value)}
              className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm font-medium text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
            >
              {eligibleOrders.map((ord) => {
                const already = uploadedOrderCodes.includes(ord.order_code);
                const detail = Object.values(ord.moment_details || {})
                  .slice(0, 1)
                  .join("");
                return (
                  <option key={ord.id} value={ord.order_code}>
                    {ord.order_code} · {ord.moment_category}
                    {detail ? ` (${detail})` : ""}
                    {already
                      ? " [Sudah dibagikan]"
                      : ` [+${PORTFOLIO_UPLOAD_BONUS_POINTS} Poin!]`}
                  </option>
                );
              })}
            </select>
            {willEarnBonus ? (
              <p className="mt-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Order ini langsung memberi bonus{" "}
                <strong>+{PORTFOLIO_UPLOAD_BONUS_POINTS} Poin</strong> begitu
                kamu upload di Member Area.
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#86868B] dark:text-slate-400">
                Bonus poin untuk order ini sudah pernah diklaim, namun kamu tetap
                bebas membagikan hasil desain tambahan di Member Area.
              </p>
            )}
          </div>

          {/* Slides Uploader */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                Slide Gambar Hasil Desain ({slides.length}/20){" "}
                <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                disabled={uploadingFiles || slides.length >= 20}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-500/25 disabled:opacity-50 dark:bg-sky-400/20 dark:text-sky-200"
              >
                {uploadingFiles ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Mengupload...
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-3.5 w-3.5" />
                    Tambah Slide
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={handleFilesSelected}
              />
            </div>

            {slides.length === 0 ? (
              <button
                type="button"
                disabled={uploadingFiles}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-500/35 bg-sky-500/[0.05] px-4 py-8 text-center transition-colors hover:bg-sky-500/10"
              >
                {uploadingFiles ? (
                  <Loader2 className="h-7 w-7 animate-spin text-sky-500" />
                ) : (
                  <Upload className="h-7 w-7 text-sky-500" />
                )}
                <p className="mt-2 text-sm font-bold text-[#1D1D1F] dark:text-white">
                  {uploadingFiles
                    ? "Sedang mengupload gambar slide..."
                    : "Klik untuk pilih slide hasil desain (bisa pilih banyak sekaligus)"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-slate-400">
                  JPG, PNG, atau WebP · Slide #1 otomatis menjadi tampilan utama
                </p>
              </button>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {slides.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative overflow-hidden rounded-2xl border border-black/10 bg-[#161616] dark:border-white/15"
                  >
                    <div
                      className={cn(
                        "relative w-full",
                        mediaType === "instastory"
                          ? "aspect-[9/16]"
                          : "aspect-[3/4]"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Slide ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                      {idx === 0 ? "Cover #1" : `#${idx + 1}`}
                    </span>
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 rounded-full bg-black/70 p-1 backdrop-blur-sm">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSlide(idx, -1)}
                        className="rounded-full p-1 text-white hover:bg-white/20 disabled:opacity-30"
                        title="Geser ke kiri"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSlide(idx)}
                        className="rounded-full p-1 text-rose-300 hover:bg-rose-500/30"
                        title="Hapus slide"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === slides.length - 1}
                        onClick={() => moveSlide(idx, 1)}
                        className="rounded-full p-1 text-white hover:bg-white/20 disabled:opacity-30"
                        title="Geser ke kanan"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
              Judul Karya <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: MT. Prau Via Patak Banteng · Sunrise Edition"
              className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
            />
          </div>

          {/* Category + Media Type */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                Tema Desain
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as PortfolioCategory)
                }
                className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
              >
                {PORTFOLIO_CATEGORY_GROUPS.map((grp) => (
                  <optgroup key={grp.group} label={grp.group}>
                    {grp.items.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                Jenis Desain
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-black/10 bg-white/80 p-1 dark:border-white/12 dark:bg-[#222224]">
                {[
                  { id: "feed" as const, label: "Feed Carousel" },
                  { id: "instastory" as const, label: "Instastory" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMediaType(opt.id)}
                    className={cn(
                      "rounded-xl py-2 text-xs font-bold transition-all",
                      mediaType === opt.id
                        ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                        : "text-[#6E6E73] dark:text-slate-300"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Caption */}
          <div>
            <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
              Review / Cerita Singkat
            </label>
            <textarea
              rows={3}
              maxLength={800}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Ceritakan pengalamanmu setelah order desain di ALAMDA CREACTIVE STUDIO..."
              className="w-full resize-none rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          {/* Instagram Post Link */}
          <div>
            <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
              Link Postingan / Profil Instagram (Opsional)
            </label>
            <div className="relative">
              <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/p/..."
                className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="liquid-glass-pill rounded-full px-5 py-2.5 text-xs font-bold text-[#6E6E73] dark:text-slate-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || uploadingFiles}
              className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Mengupload...
                </>
              ) : willEarnBonus ? (
                `Upload ke Member Area & Klaim +${PORTFOLIO_UPLOAD_BONUS_POINTS} Poin`
              ) : (
                "Upload ke Member Area"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
