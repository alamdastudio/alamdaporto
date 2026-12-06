"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  Camera,
  Palette,
  Calculator,
  Zap,
  Gift,
} from "lucide-react";
import { MotionSection } from "@/components/ui/MotionSection";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { SpatialStage4D } from "@/components/ui/SpatialStage4D";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { SelectedOrderPreset } from "@/components/sections/PricingSection";
import { calculateOrderPrice } from "@/lib/pricing";
import { WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import { MemberPublic } from "@/types/database";
import { formatRupiah } from "@/lib/utils";

interface HowToOrderSectionProps {
  selectedPreset: SelectedOrderPreset;
  member?: MemberPublic | null;
  onOpenOrderModal: () => void;
}

const STEPS = [
  {
    number: "01",
    title: "Pilih Konsep & Kirim Foto",
    desc: "Pilih kategori momen dan konsep desain favoritmu, lalu kirim foto lewat Google Drive atau WhatsApp. Tanpa DP di awal.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Proses Desain & Revisi Sepuasnya",
    desc: "Kami susun desainmu dari nol sesuai brief. Cek preview hasilnya dan ajukan revisi tanpa batas sampai kamu benar-benar puas.",
    icon: Palette,
  },
  {
    number: "03",
    title: "Setuju (ACC), Baru Bayar",
    desc: "Sudah cocok 100% dan desain disetujui? Baru lakukan pembayaran. Semua file final resolusi tinggi siap upload langsung dikirim via Google Drive.",
    icon: CheckCircle2,
  },
];

export function HowToOrderSection({
  selectedPreset,
  member = null,
  onOpenOrderModal,
}: HowToOrderSectionProps) {
  const { settings } = useSiteSettings();
  const clampedQty = Math.max(1, selectedPreset.quantity || 10);
  const priceCalc = calculateOrderPrice(
    selectedPreset.serviceType,
    clampedQty,
    Boolean(selectedPreset.includeAddon),
    settings
  );

  return (
    <MotionSection
      id="cara-order"
      className="flex min-h-[calc(100dvh-4rem)] scroll-mt-16 flex-col justify-center bg-[#FBFBFD] py-6 transition-colors duration-300 dark:bg-[#1C1C1C] sm:py-8"
    >
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        {/* Sculptural Recessed Architectural Process Stage */}
        <div className="rounded-[28px] border border-black/[0.06] bg-[#EFEFF3] px-5 py-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:rounded-[40px] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
          {/* Asymmetric Editorial Header */}
          <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-[#8E8E93]">
                Cara Order
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-5xl">
                3 Langkah Menuju Feed Estetik.
              </h2>
            </div>
            <p className="max-w-md text-base leading-relaxed text-[#6E6E73] dark:text-zinc-400">
              Tanpa DP di awal. Hitung estimasi biaya langsung di form order.
            </p>
          </div>

          {/* 3 Architectural Step Cards with Subtle Oversized Watermark Numerals */}
          <SpatialStage4D className="mt-10 sm:mt-12">
            <div className="relative grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.48, delay: index * 0.08 }}
                  >
                    <SpatialCard3D
                      intensity="medium"
                      className="liquid-glass-card relative h-full overflow-hidden rounded-2xl p-7"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-5 top-3 select-none text-6xl font-bold tabular-nums tracking-tighter text-black/[0.045] dark:text-white/[0.045]"
                      >
                        {step.number}
                      </span>
                      <div className="spatial-layer-2 flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#1D1D1F] shadow-sm dark:bg-white/[0.09] dark:text-[#F5F5F7]">
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <h3 className="spatial-layer-1 mt-6 text-lg font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                        {step.desc}
                      </p>
                    </SpatialCard3D>
                  </motion.div>
                );
              })}
            </div>
          </SpatialStage4D>

        {/* 2-Column 3D Spatial Bento: No-DP Guarantee + Pop-up Order Launcher */}
        <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-12">
          {/* Left: No-DP Guarantee & Fast Track 3D Highlight Slab */}
          <SpatialCard3D
            intensity="medium"
            className="liquid-glass-highlight flex flex-col justify-between rounded-[24px] p-7 text-white sm:p-8 lg:col-span-7"
          >
            <div className="spatial-layer-1">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>Pembayaran 100% Aman</span>
              </div>
              <h3 className="mt-3 text-2xl font-semibold leading-snug tracking-[-0.02em] sm:text-3xl">
                Tanpa DP di Awal. Bayar Setelah Disetujui.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Tidak perlu khawatir hasil meleset dari ekspektasi. Kami
                kerjakan desainmu dari nol terlebih dahulu, bebas revisi sampai
                cocok, dan pembayaran baru dilakukan setelah desain 100% kamu
                setujui (ACC).
              </p>
            </div>

            <div className="spatial-layer-2 mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs sm:grid-cols-4">
              <div className="rounded-xl bg-white/[0.06] p-3.5 backdrop-blur-sm">
                <p className="text-white/60">Uang Muka</p>
                <p className="mt-1 text-sm font-semibold text-emerald-300">
                  Rp 0 (Tanpa DP)
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.06] p-3.5 backdrop-blur-sm">
                <p className="text-white/60">Pelunasan</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  Setelah ACC
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.06] p-3.5 backdrop-blur-sm">
                <p className="text-white/60">Reguler</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  Sesuai Antrean
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.08] p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-amber-200/80">Prioritas</p>
                <p className="mt-1 text-sm font-semibold text-amber-300">
                  Fast Track
                </p>
              </div>
            </div>
          </SpatialCard3D>

          {/* Right: 3D Order Launcher Slab */}
          <SpatialCard3D
            intensity="medium"
            className="liquid-glass-card flex flex-col justify-between rounded-[24px] p-7 sm:p-8 lg:col-span-5"
          >
            <div className="spatial-layer-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                <Calculator className="h-3.5 w-3.5" />
                <span>Kalkulator &amp; Form Order</span>
              </div>

              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Siap Mulai Desain Feed-mu?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                Isi form singkat untuk memilih kategori momen, konsep desain,
                jumlah slide (5/10/15/20 atau custom), Add-On, hingga opsi Fast
                Track.
              </p>

              {/* Current Selected Preset Preview */}
              <div className="mt-5 rounded-xl border border-black/[0.06] bg-[#F5F5F7] p-4 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6E6E73] dark:text-zinc-400">
                  <span>Estimasi paket aktif</span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-300">
                    <Zap className="h-3 w-3" />
                    Fast Track tersedia
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                    {selectedPreset.serviceType === "feed"
                      ? `Feed Carousel · ${clampedQty} Slide`
                      : `Instastory · ${clampedQty} Story`}
                    {selectedPreset.includeAddon ? " + Add-On" : ""}
                  </p>
                  <p
                    className="text-lg font-bold tabular-nums"
                    style={{ color: "var(--accent-color)" }}
                  >
                    {formatRupiah(priceCalc.total)}
                  </p>
                </div>
              </div>
            </div>

            <div className="spatial-layer-2 mt-6 space-y-3">
              <button
                type="button"
                onClick={onOpenOrderModal}
                className="liquid-glass-btn-primary flex w-full cursor-pointer items-center justify-center rounded-full py-3.5 text-sm font-semibold text-white sm:text-[15px]"
              >
                Buka Form Order Sekarang
              </button>

              <a
                href="#portfolio"
                className="block text-center text-xs font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              >
                Masih memilih konsep? Lihat referensi di Portofolio
              </a>
            </div>
          </SpatialCard3D>
        </div>

        {/* Member Club & Member Area strip */}
        <div className="liquid-glass-card mt-5 flex flex-col items-start justify-between gap-5 rounded-[24px] p-6 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-start gap-4">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: "var(--accent-color)" }}
            >
              <Gift className="h-5 w-5" />
            </span>
            <div>
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-color)" }}
              >
                ALAMDA CREACTIVE STUDIO · Member Club &amp; Member Area
              </p>
              <h4 className="mt-1 text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-lg">
                {member
                  ? `Halo ${member.full_name}. Saldo kamu saat ini ${member.points_balance} Poin.`
                  : `Order Tanpa Daftar Tetap Bisa, atau Daftar Member untuk +${WELCOME_BONUS_POINTS} Poin.`}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                Setiap order selesai dan upload karya di{" "}
                <strong className="font-semibold text-[#1D1D1F] dark:text-zinc-200">
                  Member Area
                </strong>{" "}
                otomatis menambah poin. Kumpulkan 50 hingga 250 poin untuk tukar
                Gratis Add-On Grading, Gratis Instastory, Diskon Rp 25.000,
                hingga Gratis Paket 5 Slide Feed.
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            {member ? (
              <>
                <Link
                  href="/member-area"
                  className="liquid-glass-pill inline-flex flex-1 items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold text-[#1D1D1F] dark:text-zinc-100 sm:flex-none"
                >
                  Member Area
                </Link>
                <Link
                  href="/member"
                  className="liquid-glass-btn-primary inline-flex flex-1 items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold text-white sm:flex-none"
                >
                  Buka Kartu Member
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login?tab=register"
                  className="liquid-glass-btn-primary inline-flex flex-1 items-center justify-center rounded-full px-5 py-2.5 text-xs font-semibold text-white sm:flex-none"
                >
                  Daftar Member (+{WELCOME_BONUS_POINTS} Poin)
                </Link>
                <Link
                  href="/member-area"
                  className="liquid-glass-pill inline-flex items-center justify-center rounded-full px-4 py-2.5 text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Member Area
                </Link>
              </>
            )}
          </div>
        </div>
        </div>
      </div>
    </MotionSection>
  );
}
