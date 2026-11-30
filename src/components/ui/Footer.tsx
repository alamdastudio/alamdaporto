"use client";

import React from "react";
import Link from "next/link";
import {
  Instagram,
  MessageCircle,
  Music2,
  Lock,
  Globe,
  Mail,
  MapPin,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteThemeProvider";
import { buildWhatsAppUrl } from "@/lib/utils";

export function Footer() {
  const { settings } = useSiteSettings();
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Halo ${settings.brand_name || "DaoFeed"} (${settings.studio_subtitle || "Daooo | Aesthetic Visuals Studio"})! Saya ingin tanya-tanya soal jasa desain feed & Instastory ✨`
  );

  return (
    <footer className="border-t border-white/75 bg-white/55 backdrop-blur-2xl dark:border-sky-300/15 dark:bg-[#0B1429]/65">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-start">
          {/* Brand & Official Studio Identity */}
          <div className="max-w-md space-y-3">
            <Link href="/" className="inline-flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo/daofeed-wordmark-dark.png"
                alt={`${settings.brand_name || "DaoFeed"} — Aesthetic Visuals Studio`}
                className="h-12 w-auto object-contain dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo/daofeed-wordmark-light.png"
                alt={`${settings.brand_name || "DaoFeed"} — Aesthetic Visuals Studio`}
                className="hidden h-12 w-auto object-contain dark:block"
              />
            </Link>

            <p className="text-sm italic text-[#424245] dark:text-zinc-300">
              “
              {settings.tagline ||
                "Turning your mountain memories into aesthetic digital masterpieces."}
              ”
            </p>

            <div className="flex items-start gap-2 pt-1 text-xs leading-relaxed text-[#86868B] dark:text-zinc-400">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong className="font-semibold text-[#424245] dark:text-zinc-200">
                  {settings.company_name || "PT Alamda Creactive Studio"}
                </strong>{" "}
                — {settings.address}
                {settings.postal_code ? ` (${settings.postal_code})` : ""}
              </span>
            </div>
          </div>

          {/* Social & Direct Channels */}
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={settings.instagram_url || "https://instagram.com/daofeed.in"}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[#1D1D1F] transition-all hover:-translate-y-0.5 dark:text-slate-100"
            >
              <Instagram className="h-4 w-4 text-pink-500" />
              {settings.instagram_handle || "@daofeed.in"}
            </a>
            {settings.bio_site_url && (
              <a
                href={settings.bio_site_url}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[#1D1D1F] transition-all hover:-translate-y-0.5 dark:text-slate-100"
              >
                <Globe className="h-4 w-4 text-indigo-500" />
                Bio Site
              </a>
            )}
            <a
              href={settings.tiktok_url || "https://tiktok.com/@daofeed.in"}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[#1D1D1F] transition-all hover:-translate-y-0.5 dark:text-slate-100"
            >
              <Music2 className="h-4 w-4" />
              TikTok
            </a>
            {settings.email && (
              <a
                href={`mailto:${settings.email}`}
                className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-[#1D1D1F] transition-all hover:-translate-y-0.5 dark:text-slate-100"
              >
                <Mail className="h-4 w-4 text-sky-500" />
                Email
              </a>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-black/[0.06] pt-6 text-xs text-[#86868B] dark:border-white/[0.08] dark:text-zinc-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.brand_name || "DaoFeed"} ·{" "}
            {settings.company_name || "PT Alamda Creactive Studio"}. Seluruh hak
            cipta dilindungi.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/#portfolio"
              className="hover:text-[#1D1D1F] dark:hover:text-white"
            >
              Portfolio
            </Link>
            <Link
              href="/#cara-order"
              className="hover:text-[#1D1D1F] dark:hover:text-white"
            >
              Cara Order
            </Link>
            <Link
              href="/#harga"
              className="hover:text-[#1D1D1F] dark:hover:text-white"
            >
              Harga
            </Link>
            <Link
              href="/#faq"
              className="hover:text-[#1D1D1F] dark:hover:text-white"
            >
              Q&amp;A
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 hover:text-[#1D1D1F] dark:hover:text-white"
            >
              <Lock className="h-3 w-3" />
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
