"use client";

import React, { useState } from "react";
import {
  Check,
  Sparkles,
  Smartphone,
  Film,
  Palette,
  Wand2,
  Type,
  LayoutGrid,
  Infinity as InfinityIcon,
} from "lucide-react";
import { MotionSection } from "@/components/ui/MotionSection";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { OrderServiceType } from "@/lib/pricing";
import { cn, formatRupiah } from "@/lib/utils";

export interface SelectedOrderPreset {
  serviceType: OrderServiceType;
  quantity: number;
  includeAddon?: boolean;
}

interface PricingSectionProps {
  onSelectOrder: (preset: SelectedOrderPreset) => void;
  onOpenOrderModal: (preset: SelectedOrderPreset) => void;
}

const INCLUDED_BENEFITS = [
  {
    icon: Palette,
    title: "Color Grading Dramatis",
    desc: "Color grading profesional yang bikin foto makin hidup, hangat, dan berdimensi sesuai nuansa momenmu.",
  },
  {
    icon: Wand2,
    title: "Perbaikan Foto Profesional",
    desc: "Penghapusan objek mengganggu, koreksi warna, peningkatan detail, dan retouch agar hasil foto makin bersih & memukau.",
  },
  {
    icon: Type,
    title: "Typography Keren & Berkarakter",
    desc: "Tipografi modern yang pas dengan tema desainmu — mulai dari editorial, cinematic, hingga magazine layout.",
  },
  {
    icon: LayoutGrid,
    title: "Layout Feed Harmonis & Estetik",
    desc: "Penataan slide yang rapi (seamless nyambung, editorial clean, atau storytelling kekinian) agar betah di-swipe.",
  },
];

type PricingPlanId =
  | "feed-1-5"
  | "feed-6-10"
  | "feed-11-15"
  | "feed-16-20"
  | "instastory"
  | "addon";

export function PricingSection({
  onSelectOrder,
  onOpenOrderModal,
}: PricingSectionProps) {
  const { settings } = useSiteSettings();
  const [selectedPlanId, setSelectedPlanId] =
    useState<PricingPlanId>("feed-6-10");

  const feedTiers: {
    id: PricingPlanId;
    range: string;
    defaultQty: number;
    pricePerSlide: number;
    badge: string | null;
    exampleNote: string;
    desc: string;
  }[] = [
    {
      id: "feed-1-5",
      range: "1 – 5 Slide",
      defaultQty: 5,
      pricePerSlide: settings.price_tier_1_5 || 15000,
      badge: null,
      exampleNote:
        "Rekomendasi: 5 slide = " +
        formatRupiah((settings.price_tier_1_5 || 15000) * 5),
      desc: "Cocok buat highlight singkat, momen wisuda, showcase produk, atau preview trip.",
    },
    {
      id: "feed-6-10",
      range: "6 – 10 Slide",
      defaultQty: 10,
      pricePerSlide: settings.price_tier_6_10 || 14000,
      badge: "Paling Laris 🔥",
      exampleNote:
        "Rekomendasi: 10 slide = " +
        formatRupiah((settings.price_tier_6_10 || 14000) * 10),
      desc: "Favorit klien untuk cerita lengkap pendakian, pre-wedding, event, atau storytelling.",
    },
    {
      id: "feed-11-15",
      range: "11 – 15 Slide",
      defaultQty: 15,
      pricePerSlide: settings.price_tier_11_15 || 13000,
      badge: "Hemat Rp 2rb/slide",
      exampleNote:
        "Rekomendasi: 15 slide = " +
        formatRupiah((settings.price_tier_11_15 || 13000) * 15),
      desc: "Ideal untuk dokumentasi acara besar, komunitas, & recap perjalanan panjang.",
    },
    {
      id: "feed-16-20",
      range: "16 – 20 Slide",
      defaultQty: 20,
      pricePerSlide: settings.price_tier_16_20 || 12000,
      badge: "Paling Hemat 💸",
      exampleNote:
        "Rekomendasi: 20 slide = " +
        formatRupiah((settings.price_tier_16_20 || 12000) * 20),
      desc: "Tarif terbaik untuk full ekspedisi, kampanye brand, atau koleksi event besar.",
    },
  ];

  const handleSelectCard = (
    planId: PricingPlanId,
    preset: SelectedOrderPreset
  ) => {
    setSelectedPlanId(planId);
    onSelectOrder(preset);
  };

  const handleChoose = (
    planId: PricingPlanId,
    preset: SelectedOrderPreset
  ) => {
    setSelectedPlanId(planId);
    onOpenOrderModal(preset);
  };

  const isStorySelected = selectedPlanId === "instastory";
  const isAddonSelected = selectedPlanId === "addon";

  return (
    <MotionSection
      id="harga"
      className="scroll-mt-24 bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold text-[#1D1D1F] dark:text-zinc-200">
            <span>✨ PRICELIST RESMI ALAMDA CREACTIVE STUDIO</span>
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-5xl sm:leading-[1.08]">
            Jasa Desain Feed &amp; Story Instagram Premium.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#6E6E73] dark:text-zinc-400 sm:text-lg">
            Bikin feed &amp; Instastory kamu tampil beda — semakin banyak slide,
            semakin hemat. Bisa pilih rekomendasi 5 / 10 / 15 / 20 slide atau
            custom jumlah sesukamu.{" "}
            <strong className="font-semibold text-[#1D1D1F] dark:text-white">
              Tanpa DP, bayar setelah desain disetujui!
            </strong>
          </p>
        </div>

        {/* 4 Tiered Feed Carousel Cards (active blue highlight follows clicked card) */}
        <div className="mt-12 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {feedTiers.map((tier) => {
            const isSelected = selectedPlanId === tier.id;
            const badgeText = tier.badge || (isSelected ? "Dipilih ✓" : null);

            return (
              <div
                key={tier.id}
                onClick={() =>
                  handleSelectCard(tier.id, {
                    serviceType: "feed",
                    quantity: tier.defaultQty,
                  })
                }
                className={cn(
                  "relative flex cursor-pointer flex-col justify-between rounded-[30px] p-6 transition-all duration-300 hover:-translate-y-1.5",
                  isSelected
                    ? "liquid-glass-highlight text-white lg:-translate-y-1.5"
                    : "liquid-glass-card text-[#1D1D1F] dark:text-white"
                )}
              >
                {badgeText && (
                  <div
                    className={cn(
                      "absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1 text-[11px] font-bold shadow-sm transition-colors duration-300",
                      isSelected
                        ? "text-white"
                        : "border border-black/[0.08] bg-[#F5F5F7] text-[#1D1D1F] dark:border-white/15 dark:bg-[#242426] dark:text-zinc-100"
                    )}
                    style={
                      isSelected
                        ? { backgroundColor: "var(--accent-color)" }
                        : undefined
                    }
                  >
                    {badgeText}
                  </div>
                )}

                <div>
                  <p
                    className={cn(
                      "text-xs font-bold uppercase tracking-wider",
                      isSelected
                        ? "text-white/65"
                        : "text-[#86868B] dark:text-slate-400"
                    )}
                  >
                    Order Feed Carousel
                  </p>
                  <h3 className="mt-1 text-xl font-extrabold">{tier.range}</h3>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-black tracking-tight sm:text-[32px]">
                      {formatRupiah(tier.pricePerSlide)}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isSelected
                          ? "text-white/65"
                          : "text-[#86868B] dark:text-slate-400"
                      )}
                    >
                      / slide
                    </span>
                  </div>

                  <p
                    className={cn(
                      "mt-2 inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-300",
                      isSelected
                        ? "bg-white/10 text-emerald-300"
                        : "bg-[#F5F5F7] text-[#424245] dark:bg-white/[0.07] dark:text-slate-300"
                    )}
                  >
                    {tier.exampleNote}
                  </p>

                  <p
                    className={cn(
                      "mt-4 text-xs leading-relaxed",
                      isSelected
                        ? "text-white/75"
                        : "text-[#6E6E73] dark:text-slate-400"
                    )}
                  >
                    {tier.desc}
                  </p>

                  <ul className="mt-5 space-y-2 text-xs">
                    {[
                      "Bebas pilih konsep desain",
                      "Color grading hidup & dramatis",
                      "Cleanup objek mengganggu & retouch",
                      "Revisi Tanpa Batas sampai puas",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={cn(
                            "mt-0.5 h-3.5 w-3.5 shrink-0",
                            isSelected
                              ? "text-emerald-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                          strokeWidth={2.6}
                        />
                        <span
                          className={
                            isSelected
                              ? "text-white/85"
                              : "text-[#424245] dark:text-slate-300"
                          }
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChoose(tier.id, {
                      serviceType: "feed",
                      quantity: tier.defaultQty,
                    });
                  }}
                  className={cn(
                    "mt-6 w-full rounded-full py-3 text-xs font-bold transition-all active:scale-[0.98] sm:text-sm",
                    isSelected
                      ? "liquid-glass-btn-primary text-white"
                      : "liquid-glass-pill text-[#1D1D1F] hover:bg-white/90 dark:text-white dark:hover:bg-white/15"
                  )}
                  style={
                    isSelected
                      ? { backgroundColor: "var(--accent-color)" }
                      : undefined
                  }
                >
                  Order Sekarang 🚀
                </button>
              </div>
            );
          })}
        </div>

        {/* Special Row: Instastory Kekinian + Add-On Premium Footage */}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {/* Instastory Card */}
          <div
            onClick={() =>
              handleSelectCard("instastory", {
                serviceType: "instastory",
                quantity: 3,
              })
            }
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[30px] p-6 transition-all duration-300 hover:-translate-y-1 sm:flex-row sm:items-center sm:p-7",
              isStorySelected
                ? "liquid-glass-highlight text-white"
                : "liquid-glass-card text-[#1D1D1F] dark:text-white"
            )}
          >
            <div className="max-w-md">
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  isStorySelected
                    ? "text-white"
                    : "bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300"
                )}
                style={
                  isStorySelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Instastory Kekinian</span>
              </div>
              <h3 className="mt-3 text-xl font-extrabold">
                Desain Story Estetik &amp; Sinematik
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-sm leading-relaxed",
                  isStorySelected
                    ? "text-white/75"
                    : "text-[#6E6E73] dark:text-slate-400"
                )}
              >
                Format vertikal siap upload buat recap momen, highlight IG,
                event, atau story harian yang tampil lebih berkelas.
              </p>
            </div>

            <div className="mt-5 flex shrink-0 flex-row items-center justify-between gap-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.08] sm:mt-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-2xl font-black">
                  {formatRupiah(settings.price_instastory || 15000)}
                </p>
                <p
                  className={cn(
                    "text-xs",
                    isStorySelected
                      ? "text-white/65"
                      : "text-[#86868B] dark:text-slate-400"
                  )}
                >
                  per story
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleChoose("instastory", {
                    serviceType: "instastory",
                    quantity: 3,
                  });
                }}
                className={cn(
                  "rounded-full px-5 py-2.5 text-xs font-bold transition-all active:scale-95",
                  isStorySelected
                    ? "text-white shadow-md hover:brightness-110"
                    : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-white dark:hover:text-[#1D1D1F]"
                )}
                style={
                  isStorySelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                Order Story 🚀
              </button>
            </div>
          </div>

          {/* Add-On Premium Card */}
          <div
            onClick={() =>
              handleSelectCard("addon", {
                serviceType: "feed",
                quantity: 10,
                includeAddon: true,
              })
            }
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[30px] p-6 transition-all duration-300 hover:-translate-y-1 sm:flex-row sm:items-center sm:p-7",
              isAddonSelected
                ? "liquid-glass-highlight text-white"
                : "liquid-glass-card text-[#1D1D1F] dark:text-white"
            )}
          >
            <div className="max-w-md">
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  isAddonSelected
                    ? "text-white"
                    : "bg-[#F5F5F7] text-[#1D1D1F] dark:bg-white/10 dark:text-zinc-200"
                )}
                style={
                  isAddonSelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                <Film className="h-3.5 w-3.5" />
                <span>Layanan Tambahan · Add-On Premium ✨</span>
              </div>
              <h3 className="mt-3 text-xl font-extrabold">
                Footage Foto Sudah Di-Color Grading
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-sm leading-relaxed",
                  isAddonSelected
                    ? "text-white/75"
                    : "text-[#6E6E73] dark:text-slate-400"
                )}
              >
                Dapatkan seluruh file footage foto yang sudah di-color grading
                (warna lebih hidup &amp; dramatis) hanya dengan{" "}
                <strong
                  className={
                    isAddonSelected
                      ? "text-white"
                      : "text-[#1D1D1F] dark:text-white"
                  }
                >
                  Flat Fee untuk semua foto
                </strong>
                !
              </p>
            </div>

            <div className="mt-5 flex shrink-0 flex-row items-center justify-between gap-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.08] sm:mt-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p
                  className={cn(
                    "text-2xl font-black",
                    isAddonSelected
                      ? "text-white"
                      : "text-[#1D1D1F] dark:text-white"
                  )}
                  style={
                    isAddonSelected ? { color: "var(--neon-color)" } : undefined
                  }
                >
                  +{formatRupiah(settings.price_addon_footage || 15000)}
                </p>
                <p
                  className={cn(
                    "text-xs font-semibold",
                    isAddonSelected
                      ? "text-white/70"
                      : "text-[#6E6E73] dark:text-slate-400"
                  )}
                >
                  Flat Fee (Semua Foto)
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleChoose("addon", {
                    serviceType: "feed",
                    quantity: 10,
                    includeAddon: true,
                  });
                }}
                className={cn(
                  "rounded-full px-5 py-2.5 text-xs font-bold transition-all active:scale-95",
                  isAddonSelected
                    ? "text-white shadow-md hover:brightness-110"
                    : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-white dark:hover:text-[#1D1D1F]"
                )}
                style={
                  isAddonSelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                Order + Add-On ✨
              </button>
            </div>
          </div>
        </div>

        {/* Apa yang Kamu Dapat? */}
        <div className="liquid-glass-card mt-12 rounded-[34px] p-6 sm:p-9">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
                Apa yang Kamu Dapat? 🎨
              </p>
              <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
                Semua Sudah Termasuk di Setiap Order.
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Kualitas Studio · Siap Upload IG
            </span>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INCLUDED_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-[#FBFBFD] p-5 ring-1 ring-black/[0.04] dark:bg-white/[0.04] dark:ring-white/[0.07]"
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h4 className="mt-4 text-sm font-bold text-[#1D1D1F] dark:text-white">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Unlimited Revision + No-DP + Fast Track Liquid Glass Highlight Banner */}
          <div className="liquid-glass-highlight mt-7 flex flex-col items-start justify-between gap-4 rounded-3xl p-6 text-white sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-start gap-4">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <InfinityIcon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
                  Garansi Tanpa DP · Tersedia Fast Track ⚡
                </p>
                <h4 className="mt-1 text-lg font-extrabold sm:text-xl">
                  REVISI TANPA BATAS &amp; BAYAR SETELAH DESAIN DISETUJUI!
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-white/75 sm:text-sm">
                  0% DP di awal — bayar setelah desain 100% ACC. Pengerjaan
                  reguler menyesuaikan antrean, dan tersedia{" "}
                  <strong className="text-amber-300">Layanan Fast Track</strong>{" "}
                  jika butuh hasil lebih cepat!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleChoose("feed-6-10", {
                  serviceType: "feed",
                  quantity: 10,
                })
              }
              className="shrink-0 rounded-full bg-white px-6 py-3 text-xs font-extrabold text-[#1D1D1F] transition-transform hover:scale-105 active:scale-95 sm:text-sm"
            >
              Mulai Order Sekarang 🚀
            </button>
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
