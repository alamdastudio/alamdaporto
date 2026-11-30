"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import {
  ThemeModeToggle,
  useSiteSettings,
} from "@/components/providers/SiteThemeProvider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Portfolio", href: "/#portfolio" },
  { label: "Cara Order", href: "/#cara-order" },
  { label: "Harga", href: "/#harga" },
  { label: "Tentang Kami", href: "/#tentang-kami" },
  { label: "Q&A", href: "/#faq" },
];

export function Navbar({
  isAdmin: _isAdmin = false,
  onOpenOrder,
}: {
  isAdmin?: boolean;
  onOpenOrder?: () => void;
}) {
  void _isAdmin;
  const { settings } = useSiteSettings();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      {/* Floating Apple Liquid Glass Island Bar */}
      <div
        className={cn(
          "liquid-glass-nav pointer-events-auto mx-auto flex h-[58px] max-w-6xl items-center justify-between rounded-full px-3.5 transition-all duration-300 sm:h-16 sm:px-5",
          scrolled ? "scale-[0.995]" : "scale-100"
        )}
      >
        {/* Official DaoFeed Logo (auto-adapts Light & Dark) */}
        <Link
          href="/"
          className="group flex items-center pl-1 focus:outline-none"
          aria-label={settings.brand_name || "DaoFeed"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-dark.png"
            alt="daofeed.in — Aesthetic Visuals Studio"
            className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] dark:hidden sm:h-9"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-light.png"
            alt="daofeed.in — Aesthetic Visuals Studio"
            className="hidden h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] dark:block sm:h-9"
          />
        </Link>

        {/* Center Minimalist Apple Liquid Glass Nav Pills */}
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Utama">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-[13.5px] font-medium text-[#1D1D1F]/80 transition-all duration-200 hover:bg-white/65 hover:text-[#1D1D1F] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:text-slate-200/85 dark:hover:bg-white/[0.12] dark:hover:text-white dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Liquid Glass Theme Toggle + Tinted Liquid Glass Primary CTA */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ThemeModeToggle compact />
          </div>

          {onOpenOrder ? (
            <button
              type="button"
              onClick={onOpenOrder}
              className="liquid-glass-btn-primary hidden rounded-full px-5 py-2 text-[13px] font-semibold text-white transition-all active:scale-95 sm:inline-flex"
            >
              Order Sekarang
            </button>
          ) : (
            <Link
              href="/?order=1"
              className="liquid-glass-btn-primary hidden rounded-full px-5 py-2 text-[13px] font-semibold text-white transition-all active:scale-95 sm:inline-flex"
            >
              Order Sekarang
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1F] transition-colors hover:bg-white/60 dark:text-white dark:hover:bg-white/10 md:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Floating Liquid Glass Mobile Dropdown Sheet */}
      {mobileOpen && (
        <div className="liquid-glass-modal pointer-events-auto mx-auto mt-2.5 max-w-6xl rounded-[28px] p-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-2xl px-4 py-3 text-base font-medium text-[#1D1D1F] transition-colors hover:bg-white/70 dark:text-slate-100 dark:hover:bg-white/[0.08]"
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-2.5 dark:bg-white/[0.06]">
              <span className="text-xs font-semibold text-[#6E6E73] dark:text-slate-300">
                Tema Tampilan
              </span>
              <ThemeModeToggle />
            </div>

            <div className="mt-3">
              {onOpenOrder ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenOrder();
                  }}
                  className="liquid-glass-btn-primary block w-full rounded-full py-3.5 text-center text-sm font-semibold text-white"
                >
                  Order Sekarang
                </button>
              ) : (
                <Link
                  href="/?order=1"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-btn-primary block w-full rounded-full py-3.5 text-center text-sm font-semibold text-white"
                >
                  Order Sekarang
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
