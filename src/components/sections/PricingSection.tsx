"use client";

import React, { useState } from "react";
import {
  Check,
  Smartphone,
  Film,
  Palette,
  Wand2,
  Type,
  LayoutGrid,
  Infinity as InfinityIcon,
} from "lucide-react";
import { MotionSection } from "@/components/ui/MotionSection";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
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
    desc: "Color grading profesional agar foto lebih hidup, hangat, dan berdimensi sesuai karakter momenmu.",
  },
  {
    icon: Wand2,
    title: "Perbaikan Foto Profesional",
    desc: "Penghapusan objek mengganggu, koreksi warna, peningkatan detail, dan retouch agar hasil lebih bersih.",
  },
  {
    icon: Type,
    title: "Tipografi Berkarakter",
    desc: "Tipografi modern yang selaras dengan tema desain, mulai dari editorial, cinematic, hingga magazine layout.",
  },
  {
    icon: LayoutGrid,
    title: "Layout Feed Harmonis",
    desc: "Penataan slide yang rapi (seamless nyambung, editorial clean, atau storytelling) agar nyaman digeser.",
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
      range: "1 - 5 Slide",
      defaultQty: 5,
      pricePerSlide: settings.price_tier_1_5 || 15000,
      badge: null,
      exampleNote:
        "5 slide = " + formatRupiah((settings.price_tier_1_5 || 15000) * 5),
      desc: "Cocok untuk highlight singkat, momen wisuda, showcase produk, atau preview trip.",
    },
    {
      id: "feed-6-10",
      range: "6 - 10 Slide",
      defaultQty: 10,
      pricePerSlide: settings.price_tier_6_10 || 14000,
      badge: "Paling Populer",
      exampleNote:
        "10 slide = " + formatRupiah((settings.price_tier_6_10 || 14000) * 10),
      desc: "Pilihan favorit klien untuk cerita lengkap pendakian, pre-wedding, event, atau storytelling.",
    },
    {
      id: "feed-11-15",
      range: "11 - 15 Slide",
      defaultQty: 15,
      pricePerSlide: settings.price_tier_11_15 || 13000,
      badge: "Hemat Rp 2rb/slide",
      exampleNote:
        "15 slide = " + formatRupiah((settings.price_tier_11_15 || 13000) * 15),
      desc: "Ideal untuk dokumentasi acara besar, komunitas, dan recap perjalanan panjang.",
    },
    {
      id: "feed-16-20",
      range: "16 - 20 Slide",
      defaultQty: 20,
      pricePerSlide: settings.price_tier_16_20 || 12000,
      badge: "Paling Hemat",
      exampleNote:
        "20 slide = " + formatRupiah((settings.price_tier_16_20 || 12000) * 20),
      desc: "Tarif terbaik untuk ekspedisi penuh, kampanye brand, atau koleksi event besar.",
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
      className="scroll-mt-16 bg-[#FBFBFD] pb-16 transition-colors duration-300 dark:bg-[#1C1C1C] sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered First-Fold Pricelist View (fluid on phone, exact centered viewport on desktop) */}
        <div className="flex min-h-0 flex-col justify-center py-8 sm:py-10 lg:min-h-[calc(100dvh-4rem)] lg:py-8">
          {/* Section Heading */}
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
              Pricelist Resmi ALAMDA CREACTIVE STUDIO
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-5xl sm:leading-[1.06]">
              Harga Transparan per Slide.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#6E6E73] [text-wrap:balance] dark:text-zinc-400 sm:text-lg">
              Semakin banyak slide, semakin hemat. Tersedia paket rekomendasi 5 /
              10 / 15 / 20 slide atau jumlah custom.{" "}
              <strong className="font-semibold text-[#1D1D1F] dark:text-white">
                Tanpa DP, bayar setelah desain disetujui.
              </strong>
            </p>
          </div>

          {/* 4 Tiered Feed Carousel Cards */}
          <div className="mt-9 grid items-stretch gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {feedTiers.map((tier) => {
            const isSelected = selectedPlanId === tier.id;
            const badgeText = tier.badge || (isSelected ? "Dipilih" : null);

            return (
              <SpatialCard3D
                key={tier.id}
                intensity="medium"
                onClick={() =>
                  handleSelectCard(tier.id, {
                    serviceType: "feed",
                    quantity: tier.defaultQty,
                  })
                }
                className={cn(
                  "relative flex cursor-pointer flex-col justify-between rounded-[24px] p-6",
                  isSelected
                    ? "liquid-glass-highlight text-white"
                    : "liquid-glass-card text-[#1D1D1F] dark:text-[#F5F5F7]"
                )}
              >
                {badgeText && (
                  <div
                    className={cn(
                      "absolute -top-3 left-6 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-colors duration-200",
                      isSelected
                        ? "text-white"
                        : "border border-black/[0.08] bg-white text-[#1D1D1F] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-zinc-100"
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
                      "text-[11px] font-semibold uppercase tracking-[0.12em]",
                      isSelected
                        ? "text-white/65"
                        : "text-[#86868B] dark:text-zinc-400"
                    )}
                  >
                    Feed Carousel
                  </p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight">
                    {tier.range}
                  </h3>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tabular-nums tracking-tight">
                      {formatRupiah(tier.pricePerSlide)}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isSelected
                          ? "text-white/65"
                          : "text-[#86868B] dark:text-zinc-400"
                      )}
                    >
                      / slide
                    </span>
                  </div>

                  <p
                    className={cn(
                      "mt-2.5 inline-block rounded-lg px-2.5 py-1 text-[11px] font-medium tabular-nums",
                      isSelected
                        ? "bg-white/10 text-emerald-300"
                        : "bg-[#F5F5F7] text-[#424245] dark:bg-white/[0.07] dark:text-zinc-300"
                    )}
                  >
                    {tier.exampleNote}
                  </p>

                  <p
                    className={cn(
                      "mt-4 text-xs leading-relaxed",
                      isSelected
                        ? "text-white/75"
                        : "text-[#6E6E73] dark:text-zinc-400"
                    )}
                  >
                    {tier.desc}
                  </p>

                  <ul className="mt-5 space-y-2 text-xs">
                    {[
                      "Bebas pilih konsep desain",
                      "Color grading hidup & dramatis",
                      "Cleanup objek mengganggu & retouch",
                      "Revisi tanpa batas sampai puas",
                    ].map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={cn(
                            "mt-0.5 h-3.5 w-3.5 shrink-0",
                            isSelected
                              ? "text-emerald-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                          strokeWidth={2.5}
                        />
                        <span
                          className={
                            isSelected
                              ? "text-white/85"
                              : "text-[#424245] dark:text-zinc-300"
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
                    "mt-6 w-full cursor-pointer rounded-full py-3 text-xs font-semibold transition-all sm:text-[13px]",
                    isSelected
                      ? "liquid-glass-btn-primary text-white"
                      : "liquid-glass-pill text-[#1D1D1F] dark:text-white"
                  )}
                  style={
                    isSelected
                      ? { backgroundColor: "var(--accent-color)" }
                      : undefined
                  }
                >
                  Pilih Paket Ini
                </button>
              </SpatialCard3D>
            );
          })}
          </div>
        </div>

        {/* Special Row: Instastory + Add-On Footage */}
        <div className="mt-2 grid gap-5 lg:grid-cols-2">
          {/* Instastory Card */}
          <div
            onClick={() =>
              handleSelectCard("instastory", {
                serviceType: "instastory",
                quantity: 3,
              })
            }
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] p-6 transition-all duration-200 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-7",
              isStorySelected
                ? "liquid-glass-highlight text-white"
                : "liquid-glass-card text-[#1D1D1F] dark:text-[#F5F5F7]"
            )}
          >
            <div className="max-w-md">
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em]",
                  isStorySelected
                    ? "text-white/80"
                    : "text-[#6E6E73] dark:text-zinc-400"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Instastory</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                Desain Story Estetik &amp; Sinematik
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-sm leading-relaxed",
                  isStorySelected
                    ? "text-white/75"
                    : "text-[#6E6E73] dark:text-zinc-400"
                )}
              >
                Format vertikal 9:16 siap upload untuk recap momen, highlight
                IG, event, atau story harian yang lebih rapi.
              </p>
            </div>

            <div className="mt-5 flex shrink-0 flex-row items-center justify-between gap-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.08] sm:mt-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p className="text-2xl font-bold tabular-nums">
                  {formatRupiah(settings.price_instastory || 15000)}
                </p>
                <p
                  className={cn(
                    "text-xs",
                    isStorySelected
                      ? "text-white/65"
                      : "text-[#86868B] dark:text-zinc-400"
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
                  "cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition-all",
                  isStorySelected
                    ? "liquid-glass-btn-primary text-white"
                    : "liquid-glass-pill text-[#1D1D1F] dark:text-white"
                )}
                style={
                  isStorySelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                Order Story
              </button>
            </div>
          </div>

          {/* Add-On Footage Card */}
          <div
            onClick={() =>
              handleSelectCard("addon", {
                serviceType: "feed",
                quantity: 10,
                includeAddon: true,
              })
            }
            className={cn(
              "flex cursor-pointer flex-col justify-between rounded-[24px] p-6 transition-all duration-200 hover:-translate-y-0.5 sm:flex-row sm:items-center sm:p-7",
              isAddonSelected
                ? "liquid-glass-highlight text-white"
                : "liquid-glass-card text-[#1D1D1F] dark:text-[#F5F5F7]"
            )}
          >
            <div className="max-w-md">
              <div
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em]",
                  isAddonSelected
                    ? "text-white/80"
                    : "text-[#6E6E73] dark:text-zinc-400"
                )}
              >
                <Film className="h-3.5 w-3.5" />
                <span>Layanan Tambahan · Add-On</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                Footage Foto Sudah Di-Color Grading
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-sm leading-relaxed",
                  isAddonSelected
                    ? "text-white/75"
                    : "text-[#6E6E73] dark:text-zinc-400"
                )}
              >
                Dapatkan seluruh file footage foto yang sudah di-color grading
                dengan{" "}
                <strong
                  className={
                    isAddonSelected
                      ? "font-semibold text-white"
                      : "font-semibold text-[#1D1D1F] dark:text-white"
                  }
                >
                  tarif flat untuk semua foto
                </strong>
                .
              </p>
            </div>

            <div className="mt-5 flex shrink-0 flex-row items-center justify-between gap-4 border-t border-black/[0.06] pt-4 dark:border-white/[0.08] sm:mt-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
              <div className="sm:text-right">
                <p
                  className={cn(
                    "text-2xl font-bold tabular-nums",
                    isAddonSelected
                      ? "text-white"
                      : "text-[#1D1D1F] dark:text-white"
                  )}
                >
                  +{formatRupiah(settings.price_addon_footage || 15000)}
                </p>
                <p
                  className={cn(
                    "text-xs font-medium",
                    isAddonSelected
                      ? "text-white/70"
                      : "text-[#6E6E73] dark:text-zinc-400"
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
                  "cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition-all",
                  isAddonSelected
                    ? "liquid-glass-btn-primary text-white"
                    : "liquid-glass-pill text-[#1D1D1F] dark:text-white"
                )}
                style={
                  isAddonSelected
                    ? { backgroundColor: "var(--accent-color)" }
                    : undefined
                }
              >
                Order + Add-On
              </button>
            </div>
          </div>
        </div>

        {/* Apa yang Kamu Dapat? */}
        <div className="liquid-glass-card mt-10 rounded-[24px] p-6 sm:p-9">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
                Standar Produksi Studio
              </p>
              <h3 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-3xl">
                Semua Sudah Termasuk di Setiap Order.
              </h3>
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Kualitas Studio · Siap Upload Instagram
            </span>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INCLUDED_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl bg-[#F5F5F7] p-5 dark:bg-[#1C1C1C]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-[#F5F5F7]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h4 className="mt-4 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Unlimited Revision + No-DP + Fast Track Highlight Banner */}
          <div className="liquid-glass-highlight mt-7 flex flex-col items-start justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-start gap-4">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <InfinityIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  Garansi Tanpa DP · Tersedia Fast Track
                </p>
                <h4 className="mt-1 text-lg font-semibold sm:text-xl">
                  Revisi Tanpa Batas &amp; Bayar Setelah Desain Disetujui.
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-white/75 sm:text-sm">
                  0% DP di awal, pembayaran dilakukan setelah desain 100% ACC.
                  Pengerjaan reguler menyesuaikan antrean, dan tersedia{" "}
                  <strong className="font-semibold text-amber-300">
                    Layanan Fast Track
                  </strong>{" "}
                  jika butuh hasil lebih cepat.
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
              className="shrink-0 cursor-pointer rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#1D1D1F] transition-opacity hover:opacity-90 sm:text-sm"
            >
              Mulai Order Sekarang
            </button>
          </div>
        </div>
      </div>
    </MotionSection>
  );
}
