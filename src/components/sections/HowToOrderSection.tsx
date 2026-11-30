"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  CheckCircle2,
  Camera,
  Sparkles,
  Palette,
  ArrowRight,
  Calculator,
  Zap,
  Gift,
} from "lucide-react";
import { MotionSection } from "@/components/ui/MotionSection";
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
    title: "Pilih Konsep & Kirim Foto 📸",
    desc: "Pilih kategori momen & konsep desain favoritmu, lalu kirim foto lewat Google Drive atau WhatsApp. Tanpa DP di awal!",
    icon: Camera,
  },
  {
    number: "02",
    title: "Proses Desain & Revisi Sepuasnya 🎨",
    desc: "Kami racik desainmu dari nol sesuai brief. Cek preview hasilnya dan ajukan revisi tanpa batas sampai kamu benar-benar puas.",
    icon: Palette,
  },
  {
    number: "03",
    title: "Setuju (ACC), Baru Bayar ✅",
    desc: "Sudah cocok 100% dan desain disetujui? Baru lakukan pembayaran! Semua file final high-res siap upload langsung dikirim via Google Drive.",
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
      className="scroll-mt-24 bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-slate-400">
            Alur Pemesanan Mudah
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-5xl">
            3 Langkah Menuju Feed Estetik.
          </h2>
          <p className="mt-3 text-base text-[#6E6E73] dark:text-slate-400 sm:text-lg">
            Simpel, tanpa ribet, dan tanpa DP — klik tombol order kapan saja
            untuk buka kalkulator &amp; form pemesanan instan.
          </p>
        </div>

        {/* 3 Animated Steps */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: index * 0.12 }}
                className="liquid-glass-card group relative rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm transition-transform duration-300 group-hover:scale-105"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="text-3xl font-black tracking-tighter text-black/[0.08] dark:text-white/[0.08]">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold text-[#1D1D1F] dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E6E73] dark:text-slate-400">
                  {step.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Clean 2-Column Bento: No-DP Guarantee + Pop-up Order Launcher */}
        <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Left: No-DP Guarantee & Fast Track Liquid Glass Highlight Card */}
          <div className="liquid-glass-highlight flex flex-col justify-between rounded-[32px] p-7 text-white sm:p-8 lg:col-span-7">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Pembayaran 100% Aman</span>
              </div>
              <h3 className="mt-4 text-2xl font-bold leading-snug sm:text-3xl">
                Tanpa DP di Awal. Bayar Setelah Disetujui.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                Nggak perlu khawatir hasil meleset dari ekspektasi. Kami
                kerjakan desainmu dari nol terlebih dahulu, bebas revisi sampai
                cocok, dan pembayaran baru dilakukan setelah desain 100% kamu
                setujui (ACC).
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs sm:grid-cols-4">
              <div className="rounded-2xl bg-white/[0.06] p-3.5">
                <p className="text-white/60">Uang Muka</p>
                <p className="mt-1 text-sm font-bold text-emerald-300">
                  Rp 0 (Tanpa DP)
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.06] p-3.5">
                <p className="text-white/60">Pelunasan</p>
                <p className="mt-1 text-sm font-bold text-white">
                  Setelah ACC ✅
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.06] p-3.5">
                <p className="text-white/60">Reguler</p>
                <p className="mt-1 text-sm font-bold text-white">
                  Sesuai Antrean
                </p>
              </div>
              <div className="rounded-2xl bg-amber-400/15 p-3.5 ring-1 ring-amber-400/25">
                <p className="text-amber-200/80">Butuh Cepat?</p>
                <p className="mt-1 text-sm font-bold text-amber-300">
                  Fast Track ⚡
                </p>
              </div>
            </div>
          </div>

          {/* Right: Clean Liquid Glass Pop-Up Form Order Trigger Card */}
          <div className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-7 sm:p-8 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-bold text-[#1D1D1F] dark:bg-white/10 dark:text-zinc-200">
                <Calculator className="h-3.5 w-3.5" />
                <span>Form Order &amp; Kalkulator Pop-Up</span>
              </div>

              <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
                Siap Bikin Feed-mu Makin Estetik? ✨
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                Isi form singkat lewat pop-up untuk pilih kategori momen, konsep
                desain, jumlah slide rekomendasi (5/10/15/20 atau custom),
                Add-On, hingga opsi Fast Track.
              </p>

              {/* Current Selected Preset Preview */}
              <div className="mt-5 rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#86868B] dark:text-slate-400">
                  <span>Estimasi paket aktif saat ini</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-300">
                    <Zap className="h-3 w-3" />
                    Fast Track tersedia
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                    {selectedPreset.serviceType === "feed"
                      ? `Feed Carousel · ${clampedQty} Slide`
                      : `Instastory · ${clampedQty} Story`}
                    {selectedPreset.includeAddon ? " + Add-On" : ""}
                  </p>
                  <p
                    className="text-lg font-black"
                    style={{ color: "var(--accent-color)" }}
                  >
                    {formatRupiah(priceCalc.total)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={onOpenOrderModal}
                className="liquid-glass-btn-primary group flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold text-white transition-all hover:scale-[1.01] active:scale-[0.98] sm:text-base"
              >
                <Sparkles className="h-4 w-4" />
                <span>Buka Form Order Sekarang</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              <a
                href="#portfolio"
                className="block text-center text-xs font-semibold text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-slate-400 dark:hover:text-white"
              >
                Masih bingung pilih konsep? Lihat referensi di Portfolio →
              </a>
            </div>
          </div>
        </div>

        {/* ALAMDA CREACTIVE STUDIO Member Club & Member Area Strip */}
        <div className="liquid-glass-card mt-6 flex flex-col items-start justify-between gap-5 rounded-[30px] p-6 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: "var(--accent-color)" }}
            >
              <Gift className="h-6 w-6" />
            </span>
            <div>
              <p
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--accent-color)" }}
              >
                ALAMDA CREACTIVE STUDIO · Member Club &amp; Member Area 🎁
              </p>
              <h4 className="mt-1 text-base font-extrabold text-[#1D1D1F] dark:text-white sm:text-lg">
                {member
                  ? `Halo ${member.full_name}! Saldo kamu saat ini ${member.points_balance} Poin.`
                  : `Order Tanpa Daftar Tetap Bisa — atau Daftar Member & Klaim +${WELCOME_BONUS_POINTS} Poin!`}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#6E6E73] dark:text-slate-300">
                Setiap order selesai &amp; upload karya di{" "}
                <strong>Member Area</strong> otomatis menambah poin. Kumpulkan
                50–250 poin untuk tukar{" "}
                <strong>
                  Gratis Add-On Grading, Gratis Instastory, Diskon Rp 25.000,
                  hingga Gratis Paket 5 Slide Feed!
                </strong>
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            {member ? (
              <>
                <Link
                  href="/member-area"
                  className="liquid-glass-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-3 text-xs font-bold text-[#1D1D1F] dark:text-zinc-100 sm:flex-none"
                >
                  Member Area ✨
                </Link>
                <Link
                  href="/member"
                  className="liquid-glass-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-5 py-3 text-xs font-bold text-white sm:flex-none"
                >
                  Buka Kartu Member &amp; Poin →
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login?tab=register"
                  className="liquid-glass-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-5 py-3 text-xs font-bold text-white sm:flex-none"
                >
                  Daftar Member (+{WELCOME_BONUS_POINTS} Poin) ✨
                </Link>
                <Link
                  href="/member-area"
                  className="liquid-glass-pill inline-flex items-center justify-center rounded-full px-4 py-3 text-xs font-bold text-[#1D1D1F] dark:text-white"
                >
                  Member Area
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
