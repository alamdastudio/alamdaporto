"use client";

import React, { useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCheck,
  Mountain,
  LayoutGrid,
  Type,
  Wand2,
  Compass,
  Award,
  Layers,
  HeartHandshake,
  MapPin,
  Phone,
  Mail,
  Building2,
  Instagram,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { Testimonial } from "@/types/database";
import { MotionSection } from "@/components/ui/MotionSection";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { buildWhatsAppUrl } from "@/lib/utils";

interface AboutTestimonialsSectionProps {
  testimonials: Testimonial[];
}

const MAIN_SERVICES = [
  {
    number: "01",
    icon: Mountain,
    title: "Premium Feed Carousel",
    desc: "Desain konten bersambung (seamless), editorial typography, moody cinematic, hingga magazine layout untuk menceritakan setiap momen spesialmu.",
  },
  {
    number: "02",
    icon: LayoutGrid,
    title: "Aesthetic Feed Layout",
    desc: "Penataan grid Instagram agar profil personal, komunitas, acara, atau brand kamu terlihat profesional dan kohesif.",
  },
  {
    number: "03",
    icon: Type,
    title: "Typography & Branding",
    desc: "Penggunaan font yang kuat dan berkarakter untuk menonjolkan pesan “Inner Peace”, “Adventure”, maupun identitas acaramu.",
  },
  {
    number: "04",
    icon: Wand2,
    title: "Content Cleanup / Removal",
    desc: "Pembersihan elemen yang mengganggu pada foto agar hasil akhir terlihat lebih bersih dan fokus pada objek utama.",
  },
];

const UNIQUE_SELLING_POINTS = [
  {
    icon: Compass,
    title: "Beragam Konsep & Momen",
    desc: "Dari pendakian gunung, wisuda, wedding, canyoning, hingga event dan brand. Setiap desain disesuaikan dengan karakter momenmu.",
  },
  {
    icon: Award,
    title: "Standar Visual Studio",
    desc: "Menggunakan komposisi editorial, tipografi modern, dan color grading hidup yang konsisten di setiap slide.",
  },
  {
    icon: Layers,
    title: "Visual Storytelling",
    desc: "Merangkai urutan slide yang mengalir, baik konsep seamless, editorial clean, maupun magazine layout, agar audiens nyaman menggeser.",
  },
  {
    icon: HeartHandshake,
    title: "Revisi Tanpa Batas Sampai Puas",
    desc: "Garansi revisi tanpa batas sebelum ACC, karena desain terbaik adalah karya yang benar-benar sesuai dengan ceritamu.",
  },
];

const TRACK_RECORD_SERIES = [
  {
    title: "Mt. Sumbing & Mt. Sindoro Series",
    desc: "Visualisasi jalur pendakian, elevasi, dan momen puncak secara sinematik.",
  },
  {
    title: "Calming Vibes Series",
    desc: "Konten refleksi diri di alam terbuka bernuansa “Inner Peace” & “Adventure”.",
  },
  {
    title: "Carousel Pendakian, Wisuda & Event",
    desc: "Berbagai konsep desain modern dari seamless aesthetic hingga magazine layout.",
  },
];

export function AboutTestimonialsSection({
  testimonials,
}: AboutTestimonialsSectionProps) {
  const { settings } = useSiteSettings();
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === "left" ? -340 : 340,
      behavior: "smooth",
    });
  };

  const waCustomUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Halo Mindaooo (${settings.brand_name || "ALAMDA CREACTIVE STUDIO"})! Saya ingin konsultasi pemesanan kustom / kerjasama bisnis.`
  );

  const displayPhone =
    settings.whatsapp_number === "6285855179986"
      ? "+62 858-5517-9986"
      : `+${settings.whatsapp_number.replace(/^\+/, "")}`;

  return (
    <MotionSection
      id="tentang-kami"
      className="scroll-mt-16 bg-[#FBFBFD] pb-14 pt-6 transition-colors duration-300 dark:bg-[#1C1C1C] sm:pb-16 sm:pt-8 lg:pb-20 lg:pt-8"
    >
      <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
        {/* Sculptural Editorial Studio Container distinguishing Page 7 */}
        <div className="rounded-[28px] border border-black/[0.06] bg-[#EFEFF3] px-5 py-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/[0.07] dark:bg-[#141416] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:rounded-[40px] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Studio Official Logo Visual (3D Interactive Plaque) */}
          <div className="lg:col-span-5">
            <SpatialCard3D
              intensity="medium"
              className="liquid-glass-card relative mx-auto max-w-md overflow-hidden rounded-[28px] p-3"
            >
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[20px] bg-[#F5F5F7] p-10 dark:bg-[#1C1C1C] sm:p-12">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-wordmark-dark.png"
                  alt="Logo ALAMDA CREACTIVE STUDIO"
                  className="spatial-layer-2 relative h-auto w-[80%] max-w-[270px] object-contain dark:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-wordmark-light.png"
                  alt="Logo ALAMDA CREACTIVE STUDIO"
                  className="spatial-layer-2 relative hidden h-auto w-[80%] max-w-[270px] object-contain dark:block"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 px-2 pb-1">
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {settings.brand_name || "ALAMDA CREACTIVE STUDIO"}
                  </p>
                  <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
                    {settings.company_name || "PT Alamda Creactive Studio"} ·
                    Yogyakarta
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F5F5F7] px-3 py-1 text-[11px] font-semibold text-[#1D1D1F] dark:bg-white/[0.08] dark:text-zinc-200">
                  {settings.instagram_handle || "@daofeed.in"}
                </span>
              </div>
            </SpatialCard3D>
          </div>

          {/* Ringkasan Bisnis + Tagline + Visi & Misi */}
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-[#8E8E93]">
              Tentang Kami
            </p>

            <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-4xl lg:text-[42px] lg:leading-[1.1]">
              {settings.about_title || "ALAMDA CREACTIVE STUDIO"}
            </h2>

            <blockquote className="mt-5 border-l-2 border-[var(--accent-color)] pl-4 text-sm font-medium italic text-[#1D1D1F] dark:text-zinc-200 sm:text-base">
              “
              {settings.tagline ||
                "Turning your mountain memories into aesthetic digital masterpieces."}
              ”
            </blockquote>

            <p className="mt-4 text-base leading-relaxed text-[#6E6E73] dark:text-zinc-400">
              {settings.about_description}
            </p>

            {/* Visi & Misi Cards */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="liquid-glass-card rounded-2xl p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                  Visi Kami
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#1D1D1F] dark:text-zinc-200">
                  {settings.vision}
                </p>
              </div>
              <div className="liquid-glass-card rounded-2xl p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
                  Misi Kami
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#1D1D1F] dark:text-zinc-200">
                  {settings.mission}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16 border-t border-black/[0.06] pt-14 dark:border-white/[0.08]">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
              Layanan Utama Studio
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-3xl">
              Paket Desain yang Dipersonalisasi untuk Kontenmu.
            </h3>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MAIN_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.number}
                  className="liquid-glass-card flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#F5F5F7]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-semibold tabular-nums tracking-wider text-[#86868B] dark:text-zinc-500">
                        {svc.number}
                      </span>
                    </div>
                    <h4 className="mt-5 text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {svc.title}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400 sm:text-[13px]">
                      {svc.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
              Nilai Tambah Studio
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-3xl">
              Kenapa Klien Memilih Kami?
            </h3>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNIQUE_SELLING_POINTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="liquid-glass-card rounded-2xl p-5"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#1D1D1F] dark:bg-white/[0.08] dark:text-[#F5F5F7]">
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
        </div>

        <div className="mt-14 grid gap-5 lg:grid-cols-12">
          <SpatialCard3D
            intensity="medium"
            className="liquid-glass-highlight rounded-[24px] p-7 text-white sm:p-8 lg:col-span-6"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300">
              Portofolio &amp; Rekam Jejak
            </p>
            <h3 className="mt-2.5 text-2xl font-semibold tracking-[-0.02em]">
              Berpengalaman Mengelola Beragam Seri Visual.
            </h3>
            <p className="mt-2 text-sm text-white/75">
              Dipercaya mendokumentasikan perjalanan gunung, wisuda, acara
              komunitas, hingga konten brand menjadi karya visual berkelas:
            </p>

            <ul className="mt-6 space-y-3">
              {TRACK_RECORD_SERIES.map((series) => (
                <li
                  key={series.title}
                  className="flex items-start gap-3 rounded-xl bg-white/[0.06] p-4"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {series.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">
                      {series.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </SpatialCard3D>

          <SpatialCard3D
            intensity="medium"
            className="liquid-glass-card flex flex-col justify-between rounded-[24px] p-7 sm:p-8 lg:col-span-6"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
                Kontak &amp; Identitas Usaha
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Siap Meningkatkan Level Konten Instagram Anda?
              </h3>
              <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-zinc-400">
                Tersedia untuk pemesanan reguler, proyek kustom, maupun
                kerjasama bisnis dan komunitas.
              </p>

              <div className="mt-6 space-y-3 rounded-xl border border-black/[0.06] bg-[#F5F5F7] p-5 text-sm dark:border-white/[0.08] dark:bg-[#1C1C1C]">
                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#86868B]" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] dark:text-zinc-400">
                      Nama Pelaku Usaha
                    </p>
                    <p className="font-semibold text-[#1D1D1F] dark:text-white">
                      {settings.company_name || "PT Alamda Creactive Studio"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#86868B]" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] dark:text-zinc-400">
                      Alamat Studio
                    </p>
                    <p className="text-xs leading-relaxed text-[#424245] dark:text-zinc-300 sm:text-sm">
                      {settings.address}
                      {settings.postal_code
                        ? `, Kode Pos ${settings.postal_code}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 border-t border-black/[0.06] pt-3 dark:border-white/[0.08] sm:grid-cols-2">
                  <a
                    href={waCustomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F] hover:underline dark:text-zinc-200"
                  >
                    <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{displayPhone}</span>
                  </a>
                  <a
                    href={`mailto:${settings.email || "alamda.studio@gmail.com"}`}
                    className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F] hover:underline dark:text-zinc-200"
                  >
                    <Mail className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                    <span className="truncate">
                      {settings.email || "alamda.studio@gmail.com"}
                    </span>
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={settings.instagram_url || "https://instagram.com/daofeed.in"}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-zinc-100"
              >
                <Instagram className="h-3.5 w-3.5" />
                {settings.instagram_handle || "@daofeed.in"}
              </a>
              <a
                href={settings.bio_site_url || "https://bio.site/daofeed.in"}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-zinc-100"
              >
                <Globe className="h-3.5 w-3.5" />
                bio.site/daofeed.in
              </a>
              <a
                href={waCustomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-btn-primary inline-flex items-center rounded-full px-4 py-2 text-xs font-semibold text-white"
              >
                Kerjasama &amp; Order Kustom
              </a>
            </div>
          </SpatialCard3D>
        </div>

        <div className="mt-20 border-t border-black/[0.06] pt-16 dark:border-white/[0.08]">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6E6E73] dark:text-zinc-400">
                Testimoni Client
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] sm:text-4xl">
                Kata Mereka yang Sudah Coba.
              </h3>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollByCards("left")}
                aria-label="Geser testimoni ke kiri"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#242426] dark:text-white dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCards("right")}
                aria-label="Geser testimoni ke kanan"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#242426] dark:text-white dark:hover:bg-white/10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:gap-5 sm:px-0"
          >
            {testimonials.map((t) => (
              <article
                key={t.id}
                className="liquid-glass-card flex w-[300px] shrink-0 snap-start flex-col justify-between rounded-[22px] p-5 sm:w-[350px]"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-black/[0.05] pb-3.5 dark:border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white"
                        style={{ backgroundColor: "var(--accent-color)" }}
                      >
                        {t.client_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1D1D1F] dark:text-white">
                          {t.client_name}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] dark:text-zinc-400">
                          {t.client_handle ||
                            t.role_or_category ||
                            "Client ALAMDA CREACTIVE STUDIO"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: t.rating || 5 }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                  </div>

                  {t.screenshot_url ? (
                    <div className="mt-4 overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.screenshot_url}
                        alt={`Testimoni ${t.client_name}`}
                        loading="lazy"
                        className="w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5 rounded-xl bg-[#F5F5F7] p-3.5 dark:bg-[#1C1C1C]">
                      <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#1D1D1F] shadow-sm dark:bg-[#28282B] dark:text-zinc-100 sm:text-[13px]">
                        <p>{t.content}</p>
                        <p className="mt-1 text-right text-[10px] text-[#86868B] dark:text-zinc-400">
                          {t.chat_time || "14:20"}
                        </p>
                      </div>

                      {t.chat_reply && (
                        <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-[#E7F8ED] px-3.5 py-2.5 text-xs leading-relaxed text-[#14532D] shadow-sm dark:bg-emerald-950/80 dark:text-emerald-200">
                          <p>{t.chat_reply}</p>
                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-emerald-700/70 dark:text-emerald-300/70">
                            <span>Mindaooo</span>
                            <CheckCheck className="h-3 w-3 text-sky-500" />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {t.role_or_category && (
                  <p className="mt-4 text-[11px] font-medium text-[#86868B] dark:text-zinc-400">
                    {t.role_or_category}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
        </div>
      </div>
    </MotionSection>
  );
}
