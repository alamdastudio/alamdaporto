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
  Sparkles,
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
    emoji: "🏔️",
    title: "Beragam Konsep & Momen",
    desc: "Dari pendakian gunung, wisuda, wedding, canyoning, hingga event & brand — setiap desain disesuaikan dengan karakter momenmu.",
  },
  {
    emoji: "✨",
    title: "Premium Visuals High-End",
    desc: "Menggunakan standar desain high-end, tipografi modern, dan color grading hidup yang jarang ditemukan di jasa desain umum.",
  },
  {
    emoji: "🎨",
    title: "Visual Storytelling",
    desc: "Ahli merangkai urutan slide yang mengalir — baik konsep seamless, editorial clean, maupun magazine layout — biar audiens betah swipe.",
  },
  {
    emoji: "💖",
    title: "Revisi Tanpa Batas Sampai Puas",
    desc: "Garansi revisi tanpa batas sampai kamu puas banget! Karena desain yang bagus itu adalah desain yang kamu suka dan banggakan.",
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
    `Halo ${settings.studio_subtitle || "Daooo | Aesthetic Visuals Studio"}! Saya ingin konsultasi pemesanan kustom / kerjasama bisnis ✨`
  );

  const displayPhone =
    settings.whatsapp_number === "6285855179986"
      ? "+62 858-5517-9986"
      : `+${settings.whatsapp_number.replace(/^\+/, "")}`;

  return (
    <MotionSection
      id="tentang-kami"
      className="scroll-mt-24 bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* 1. BUSINESS PROFILE HERO ROW */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Studio Official Logo Visual */}
          <div className="lg:col-span-5">
            <div className="liquid-glass-card relative mx-auto max-w-md overflow-hidden rounded-[36px] p-3">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[28px] bg-white/80 p-10 ring-1 ring-white/80 backdrop-blur-md dark:bg-gradient-to-br dark:from-[#182644]/85 dark:via-[#14203A]/80 dark:to-[#10192E]/85 dark:ring-sky-300/15 sm:p-12">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-wordmark-dark.png"
                  alt={`Logo ${settings.studio_subtitle || "Daooo | Aesthetic Visuals Studio"}`}
                  className="h-auto w-[80%] max-w-[270px] object-contain dark:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-wordmark-light.png"
                  alt={`Logo ${settings.studio_subtitle || "Daooo | Aesthetic Visuals Studio"}`}
                  className="hidden h-auto w-[80%] max-w-[270px] object-contain dark:block"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 px-2 pb-1">
                <div>
                  <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                    {settings.studio_subtitle ||
                      "Daooo | Aesthetic Visuals Studio"}
                  </p>
                  <p className="text-xs text-[#86868B] dark:text-zinc-400">
                    {settings.company_name || "PT Alamda Creactive Studio"} ·
                    Yogyakarta
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {settings.instagram_handle || "@daofeed.in"}
                </span>
              </div>
            </div>
          </div>

          {/* Ringkasan Bisnis + Tagline + Visi & Misi */}
          <div className="lg:col-span-7">
            <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#1D1D1F] dark:text-sky-100">
              <Compass className="h-3.5 w-3.5 text-[#1D1D1F] dark:text-sky-300" />
              <span>Profil Bisnis Resmi · Tentang Kami</span>
            </div>

            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              {settings.about_title || "Daooo | Aesthetic Visuals Studio"}
            </h2>

            <blockquote className="liquid-glass-card mt-4 rounded-2xl border-l-4 border-l-[var(--accent-color)] px-4 py-3 text-sm font-semibold italic text-[#1D1D1F] dark:text-slate-100 sm:text-base">
              “
              {settings.tagline ||
                "Turning your mountain memories into aesthetic digital masterpieces."}
              ”
            </blockquote>

            <p className="mt-4 text-base leading-relaxed text-[#52525B] dark:text-slate-300">
              {settings.about_description}
            </p>

            {/* Visi & Misi Cards */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="liquid-glass-card rounded-3xl p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-[#1D1D1F] dark:text-white">
                  Visi Kami
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#424245] dark:text-slate-300">
                  {settings.vision}
                </p>
              </div>
              <div className="liquid-glass-card rounded-3xl p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-[#1D1D1F] dark:text-white">
                  Misi Kami
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#424245] dark:text-slate-300">
                  {settings.mission}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. LAYANAN UTAMA */}
        <div className="mt-16 border-t border-black/[0.06] pt-14 dark:border-white/[0.08]">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
              Layanan Utama Studio
            </p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
              Paket Desain yang Dipersonalisasi untuk Kontenmu.
            </h3>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MAIN_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.number}
                  className="liquid-glass-card group flex flex-col justify-between rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm"
                        style={{ backgroundColor: "var(--accent-color)" }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-2xl font-black text-black/[0.08] dark:text-white/[0.08]">
                        {svc.number}
                      </span>
                    </div>
                    <h4 className="mt-5 text-base font-bold text-[#1D1D1F] dark:text-white">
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

        {/* 3. KENAPA PILIH KAMI */}
        <div className="mt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
              Nilai Tambah (Unique Selling Points)
            </p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-3xl">
              Kenapa Klien Memilih Kami?
            </h3>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNIQUE_SELLING_POINTS.map((item) => (
              <div
                key={item.title}
                className="liquid-glass-card rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5"
              >
                <span className="text-2xl">{item.emoji}</span>
                <h4 className="mt-3 text-sm font-bold text-[#1D1D1F] dark:text-white">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73] dark:text-zinc-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 4. REKAM JEJAK & IDENTITAS RESMI PELAKU USAHA */}
        <div className="mt-14 grid gap-6 lg:grid-cols-12">
          <div className="liquid-glass-highlight rounded-[32px] p-7 text-white sm:p-8 lg:col-span-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Portofolio &amp; Rekam Jejak</span>
            </div>
            <h3 className="mt-4 text-2xl font-extrabold tracking-tight">
              Berpengalaman Mengelola Beragam Seri Visual 🏔️✨
            </h3>
            <p className="mt-2 text-sm text-white/70">
              Dipercaya mendokumentasikan perjalanan gunung, wisuda, acara
              komunitas, hingga konten brand menjadi karya visual berkelas:
            </p>

            <ul className="mt-6 space-y-4">
              {TRACK_RECORD_SERIES.map((series) => (
                <li
                  key={series.title}
                  className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-4"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      {series.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">
                      {series.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="liquid-glass-card flex flex-col justify-between rounded-[32px] p-7 sm:p-8 lg:col-span-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
                Kontak &amp; Identitas Usaha
              </p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
                Siap Meningkatkan Level Konten Instagram Anda?
              </h3>
              <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-zinc-400">
                Tersedia untuk pemesanan reguler, proyek kustom, maupun
                kerjasama bisnis &amp; komunitas.
              </p>

              <div className="mt-6 space-y-3 rounded-2xl border border-black/[0.06] bg-white p-5 text-sm dark:border-sky-200/10 dark:bg-[#0E1629]">
                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#86868B]" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] dark:text-zinc-400">
                      Nama Pelaku Usaha
                    </p>
                    <p className="font-bold text-[#1D1D1F] dark:text-white">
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

                <div className="grid gap-3 border-t border-black/[0.05] pt-3 dark:border-white/[0.08] sm:grid-cols-2">
                  <a
                    href={waCustomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F] hover:underline dark:text-zinc-200"
                  >
                    <Phone className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{displayPhone}</span>
                  </a>
                  <a
                    href={`mailto:${settings.email || "alamda.studio@gmail.com"}`}
                    className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F] hover:underline dark:text-zinc-200"
                  >
                    <Mail className="h-3.5 w-3.5 text-sky-500" />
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
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <Instagram className="h-3.5 w-3.5 text-pink-500" />
                {settings.instagram_handle || "@daofeed.in"}
              </a>
              <a
                href={settings.bio_site_url || "https://bio.site/daofeed.in"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#1C1C20] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <Globe className="h-3.5 w-3.5 text-indigo-500" />
                bio.site/daofeed.in
              </a>
              <a
                href={waCustomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                Kerjasama &amp; Order Kustom ✨
              </a>
            </div>
          </div>
        </div>

        {/* 5. HORIZONTAL SCROLLABLE CLIENT TESTIMONIALS */}
        <div className="mt-20 border-t border-black/[0.06] pt-16 dark:border-white/[0.08]">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#86868B] dark:text-zinc-400">
                Testimoni Client 💖
              </p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white sm:text-4xl">
                Kata Mereka yang Sudah Coba.
              </h3>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollByCards("left")}
                aria-label="Geser testimoni ke kiri"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#141417] dark:text-white dark:hover:bg-white/10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCards("right")}
                aria-label="Geser testimoni ke kanan"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#141417] dark:text-white dark:hover:bg-white/10"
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
                className="liquid-glass-card flex w-[300px] shrink-0 snap-start flex-col justify-between rounded-[28px] p-5 sm:w-[350px]"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-black/[0.05] pb-3.5 dark:border-white/[0.08]">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: "var(--accent-color)" }}
                      >
                        {t.client_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                          {t.client_name}
                        </p>
                        <p className="text-[11px] text-[#86868B] dark:text-zinc-400">
                          {t.client_handle ||
                            t.role_or_category ||
                            "Client DaoFeed"}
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
                    <div className="mt-4 overflow-hidden rounded-2xl border border-black/[0.06] dark:border-white/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={t.screenshot_url}
                        alt={`Testimoni ${t.client_name}`}
                        loading="lazy"
                        className="w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2.5 rounded-2xl bg-[#EFEFF4]/70 p-3.5 dark:bg-white/[0.04]">
                      <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#1D1D1F] shadow-sm dark:bg-[#1E1E24] dark:text-zinc-100 sm:text-[13px]">
                        <p>{t.content}</p>
                        <p className="mt-1 text-right text-[10px] text-[#86868B] dark:text-zinc-400">
                          {t.chat_time || "14:20"}
                        </p>
                      </div>

                      {t.chat_reply && (
                        <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-md bg-[#E7F8ED] px-3.5 py-2.5 text-xs leading-relaxed text-[#14532D] shadow-sm dark:bg-emerald-950/80 dark:text-emerald-200">
                          <p>{t.chat_reply}</p>
                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-emerald-700/70 dark:text-emerald-300/70">
                            <span>DaoFeed</span>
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
    </MotionSection>
  );
}
