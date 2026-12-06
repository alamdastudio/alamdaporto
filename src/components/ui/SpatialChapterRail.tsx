"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  { id: "hero-top", label: "Beranda" },
  { id: "showcase", label: "Highlighted Showcase" },
  { id: "preview-karya", label: "Preview Karya" },
  { id: "portfolio", label: "Portofolio" },
  { id: "cara-order", label: "Cara Order" },
  { id: "harga", label: "Daftar Harga" },
  { id: "tentang-kami", label: "Tentang Kami" },
  { id: "faq", label: "Q&A" },
];

/**
 * Minimal Apple-Style Floating Chapter Indicator (Desktop xl+ only)
 * Gives spatial orientation across page chapters with 1-click smooth jump.
 */
export function SpatialChapterRail() {
  const [activeId, setActiveId] = useState("hero-top");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0, 0.25, 0.5, 0.75] }
    );

    const els: Element[] = [];
    for (const ch of CHAPTERS) {
      const el = document.getElementById(ch.id);
      if (el) {
        observer.observe(el);
        els.push(el);
      }
    }

    return () => {
      for (const el of els) observer.unobserve(el);
      observer.disconnect();
    };
  }, []);

  return (
    <nav
      aria-label="Navigasi bagian halaman"
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
    >
      {CHAPTERS.map((ch) => {
        const active = activeId === ch.id;
        return (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            onClick={(e) => {
              const target = document.getElementById(ch.id);
              if (target) {
                e.preventDefault();
                target.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }
            }}
            aria-label={ch.label}
            aria-current={active ? "location" : undefined}
            className="group flex items-center gap-2.5 py-0.5"
          >
            <span
              className={cn(
                "pointer-events-none rounded-full bg-[#1D1D1F]/85 px-2.5 py-1 text-[10.5px] font-medium tracking-wide text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 dark:bg-white/90 dark:text-[#1D1D1F]",
                active ? "translate-x-0" : "translate-x-1"
              )}
            >
              {ch.label}
            </span>
            <span
              className={cn(
                "block rounded-full transition-all duration-300",
                active
                  ? "h-5 w-1.5 bg-[#1D1D1F] dark:bg-white"
                  : "h-1.5 w-1.5 bg-black/20 group-hover:bg-black/55 dark:bg-white/25 dark:group-hover:bg-white/65"
              )}
              style={
                active ? { backgroundColor: "var(--accent-color)" } : undefined
              }
            />
          </a>
        );
      })}
    </nav>
  );
}
