"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, User } from "lucide-react";
import {
  ThemeModeToggle,
  useSiteSettings,
} from "@/components/providers/SiteThemeProvider";
import { MemberPublic } from "@/types/database";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Portfolio", href: "/#portfolio" },
  { label: "Member Area", href: "/member-area" },
  { label: "Cara Order", href: "/#cara-order" },
  { label: "Harga", href: "/#harga" },
  { label: "Tentang Kami", href: "/#tentang-kami" },
  { label: "Q&A", href: "/#faq" },
];

export function Navbar({
  isAdmin: _isAdmin = false,
  member = null,
  onOpenOrder,
}: {
  isAdmin?: boolean;
  member?: MemberPublic | null;
  onOpenOrder?: () => void;
}) {
  void _isAdmin;
  const firstName = member?.full_name.split(" ")[0] || "";
  const { settings } = useSiteSettings();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "liquid-glass-nav fixed inset-x-0 top-0 z-50 transition-shadow duration-200",
        scrolled && "shadow-[0_1px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_16px_rgba(0,0,0,0.45)]"
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Official Studio Logo (auto-adapts Light & Dark) */}
        <Link
          href="/"
          className="group flex items-center"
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

        {/* Center Apple Minimalist Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#1D1D1F]/75 transition-colors duration-150 hover:text-[#1D1D1F] dark:text-[#F5F5F7]/75 dark:hover:text-white lg:px-3.5"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Theme Toggle + Member/Login + Primary Order CTA */}
        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <ThemeModeToggle compact />
          </div>

          {member ? (
            <Link
              href="/member"
              title="Buka Member Dashboard & Poin"
              className="hidden items-center gap-2 rounded-full border border-black/[0.08] bg-black/[0.03] py-1 pl-1.5 pr-3 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-black/[0.06] dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-100 dark:hover:bg-white/[0.1] sm:inline-flex"
            >
              {member.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={member.avatar_url}
                  alt={member.full_name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: "var(--accent-color)" }}
                >
                  {firstName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="max-w-[80px] truncate">{firstName}</span>
              <span className="tabular-nums text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
                {member.points_balance} pt
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#1D1D1F]/80 transition-colors hover:bg-black/[0.05] hover:text-[#1D1D1F] dark:text-[#F5F5F7]/80 dark:hover:bg-white/[0.08] dark:hover:text-white sm:inline-flex"
            >
              <User className="h-3.5 w-3.5" />
              <span>Masuk</span>
            </Link>
          )}

          {onOpenOrder ? (
            <button
              type="button"
              onClick={onOpenOrder}
              className="liquid-glass-btn-primary hidden cursor-pointer rounded-full px-4 py-2 text-[13px] font-medium text-white sm:inline-flex"
            >
              Order Sekarang
            </button>
          ) : (
            <Link
              href="/?order=1"
              className="liquid-glass-btn-primary hidden rounded-full px-4 py-2 text-[13px] font-medium text-white sm:inline-flex"
            >
              Order Sekarang
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#1D1D1F] transition-colors hover:bg-black/[0.05] dark:text-white dark:hover:bg-white/10 md:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Clean Apple Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-black/[0.06] bg-white/95 px-4 pb-5 pt-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#1C1C1C]/95 md:hidden">
          <nav className="flex flex-col gap-0.5" aria-label="Navigasi mobile">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-3 text-[15px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04] dark:text-[#F5F5F7] dark:hover:bg-white/[0.06]"
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 dark:bg-white/[0.06]">
              <span className="text-xs font-medium text-[#6E6E73] dark:text-zinc-300">
                Tema Tampilan
              </span>
              <ThemeModeToggle />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {member ? (
                <Link
                  href="/member"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-full py-3 text-center text-xs font-semibold text-[#1D1D1F] dark:text-zinc-100"
                >
                  <span className="truncate">{firstName}</span>
                  <span className="tabular-nums text-[#6E6E73] dark:text-zinc-400">
                    ({member.points_balance} pt)
                  </span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-full py-3 text-center text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  <User className="h-3.5 w-3.5" />
                  Masuk / Daftar
                </Link>
              )}

              {onOpenOrder ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenOrder();
                  }}
                  className="liquid-glass-btn-primary block w-full cursor-pointer rounded-full py-3 text-center text-xs font-semibold text-white"
                >
                  Order Sekarang
                </button>
              ) : (
                <Link
                  href="/?order=1"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-btn-primary block w-full rounded-full py-3 text-center text-xs font-semibold text-white"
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
