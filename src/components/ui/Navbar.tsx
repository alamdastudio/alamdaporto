"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, User, Sparkles } from "lucide-react";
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
        {/* Official Studio Logo (auto-adapts Light & Dark) */}
        <Link
          href="/"
          className="group flex items-center pl-1 focus:outline-none"
          aria-label={settings.brand_name || "ALAMDA CREACTIVE STUDIO"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-dark.png"
            alt="ALAMDA CREACTIVE STUDIO"
            className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] dark:hidden sm:h-9"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo/daofeed-wordmark-light.png"
            alt="ALAMDA CREACTIVE STUDIO"
            className="hidden h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] dark:block sm:h-9"
          />
        </Link>

        {/* Center Minimalist Apple Liquid Glass Nav Pills (clean spacing on iPad & PC) */}
        <nav
          className="hidden items-center gap-0.5 md:flex"
          aria-label="Utama"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-2.5 py-2 text-[12.5px] font-medium text-[#1D1D1F]/80 transition-all duration-200 hover:bg-white/65 hover:text-[#1D1D1F] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:text-slate-200/85 dark:hover:bg-white/[0.12] dark:hover:text-white dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] lg:px-3.5 lg:text-[13.5px]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls: Liquid Glass Theme Toggle + Member/Login Pill + Order CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:block">
            <ThemeModeToggle compact />
          </div>

          {member ? (
            <Link
              href="/member"
              title="Buka Member Dashboard & Poin"
              className="liquid-glass-pill hidden items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-xs font-bold text-[#1D1D1F] transition-all hover:scale-[1.02] dark:text-zinc-100 sm:inline-flex"
            >
              {member.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={member.avatar_url}
                  alt={member.full_name}
                  className="h-6 w-6 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/25"
                />
              ) : (
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: "var(--accent-color)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              )}
              <span className="max-w-[80px] truncate">{firstName}</span>
              <span className="rounded-full bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-black text-[#1D1D1F] dark:bg-white/15 dark:text-white">
                {member.points_balance} Poin
              </span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="liquid-glass-pill hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-[#1D1D1F] transition-all hover:scale-[1.02] dark:text-slate-100 sm:inline-flex"
            >
              <User className="h-3.5 w-3.5" />
              <span>Masuk</span>
            </Link>
          )}

          {onOpenOrder ? (
            <button
              type="button"
              onClick={onOpenOrder}
              className="liquid-glass-btn-primary hidden rounded-full px-4 py-2 text-[12.5px] font-semibold text-white transition-all active:scale-95 sm:inline-flex lg:px-5 lg:text-[13px]"
            >
              Order Sekarang
            </button>
          ) : (
            <Link
              href="/?order=1"
              className="liquid-glass-btn-primary hidden rounded-full px-4 py-2 text-[12.5px] font-semibold text-white transition-all active:scale-95 sm:inline-flex lg:px-5 lg:text-[13px]"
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

            <div className="mt-2 grid grid-cols-2 gap-2">
              {member ? (
                <Link
                  href="/member"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-full py-2.5 text-center text-xs font-bold text-[#1D1D1F] dark:text-zinc-100"
                >
                  {member.avatar_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={member.avatar_url}
                      alt={member.full_name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--accent-color)" }}
                    />
                  )}
                  <span className="truncate">{firstName}</span> ·{" "}
                  {member.points_balance} Poin
                </Link>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-full py-3 text-center text-xs font-bold text-[#1D1D1F] dark:text-white"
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
                  className="liquid-glass-btn-primary block w-full rounded-full py-3 text-center text-xs font-bold text-white"
                >
                  Order Sekarang
                </button>
              ) : (
                <Link
                  href="/?order=1"
                  onClick={() => setMobileOpen(false)}
                  className="liquid-glass-btn-primary block w-full rounded-full py-3 text-center text-xs font-bold text-white"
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
