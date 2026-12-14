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
  { label: "Home", href: "/#hero-top" },
  { label: "Portofolio", href: "/#portfolio" },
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
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (href.startsWith("/#") && window.location.pathname === "/") {
      const id = href.slice(2);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        setMobileOpen(false);
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `/#${id}`);
        return;
      }
    }
    setMobileOpen(false);
  };

  return (
    <header
      className={cn(
        "liquid-glass-nav fixed inset-x-0 top-0 z-50 transition-shadow duration-200",
        scrolled &&
          "shadow-[0_1px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_16px_rgba(0,0,0,0.45)]"
      )}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Official Studio Logo (auto-adapts Light & Dark) */}
        <Link
          href="/"
          className="group flex shrink-0 items-center"
          aria-label={settings.brand_name || "ALAMDA CREACTIVE STUDIO"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-dark.png"
            alt="ALAMDA CREACTIVE STUDIO"
            className="h-7 w-auto object-contain transition-opacity duration-200 group-hover:opacity-80 dark:hidden sm:h-8"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-light.png"
            alt="ALAMDA CREACTIVE STUDIO"
            className="hidden h-7 w-auto object-contain transition-opacity duration-200 group-hover:opacity-80 dark:block sm:h-8"
          />
        </Link>

        {/* Center Apple Minimalist Navigation (Desktop & iPad Landscape lg+) */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Navigasi utama"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-medium text-[#1D1D1F]/75 transition-colors duration-150 hover:text-[#1D1D1F] dark:text-[#F5F5F7]/75 dark:hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Adaptive for Mobile (HP), iPad & Desktop */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:block">
            <ThemeModeToggle compact />
          </div>

          {/* Direct Order CTA visible on Mobile (compact) + iPad + Desktop */}
          {onOpenOrder ? (
            <button
              type="button"
              onClick={onOpenOrder}
              className="liquid-glass-btn-primary inline-flex cursor-pointer items-center justify-center rounded-full px-3.5 py-2 text-xs font-medium text-white sm:px-4 sm:text-[13px]"
            >
              <span className="sm:hidden">Order</span>
              <span className="hidden sm:inline">Order Sekarang</span>
            </button>
          ) : (
            <Link
              href="/?order=1"
              className="liquid-glass-btn-primary inline-flex items-center justify-center rounded-full px-3.5 py-2 text-xs font-medium text-white sm:px-4 sm:text-[13px]"
            >
              <span className="sm:hidden">Order</span>
              <span className="hidden sm:inline">Order Sekarang</span>
            </Link>
          )}

          {/* Touch-friendly 44px Menu button for HP & iPad Portrait */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-[#1D1D1F] transition-colors hover:bg-black/[0.05] dark:text-white dark:hover:bg-white/10 lg:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
            <span className="hidden text-xs font-medium md:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Clean Apple Mobile & iPad Drawer */}
      {mobileOpen && (
        <div
          className="border-t border-black/[0.06] bg-white/95 px-4 pb-5 pt-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1C1C1C]/95 lg:hidden"
          style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
        >
          <nav
            className="mx-auto flex max-w-2xl flex-col gap-0.5"
            aria-label="Navigasi mobile"
          >
            <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className="flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 dark:bg-white/[0.06]">
              <span className="text-xs font-medium text-[#6E6E73] dark:text-zinc-300">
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
                  className="liquid-glass-btn-primary block min-h-[46px] w-full cursor-pointer rounded-full py-3 text-center text-sm font-semibold text-white"
                >
                  Order Sekarang
                </button>
              ) : (
                <Link
                  href="/?order=1"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-btn-primary block min-h-[46px] w-full rounded-full py-3 text-center text-sm font-semibold text-white"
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
