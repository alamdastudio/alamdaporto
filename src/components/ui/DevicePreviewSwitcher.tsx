"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Monitor,
  Tablet,
  Smartphone,
  RotateCw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

type DeviceMode = "pc" | "ipad" | "mobile";

/**
 * Interactive Apple Liquid Glass Viewport Preview Switcher (Mobile · iPad · PC)
 * - Floating compact dock on PC screens so visitors/Admin can switch live between
 *   PC (Full), iPad (820px / 1080px landscape), and Mobile (390px iPhone frame)
 * - Uses a real sandbox-free same-origin iframe (?device_preview=1) so authentic
 *   CSS media queries & responsive breakpoints fire natively inside each device!
 */
export function DevicePreviewSwitcher() {
  const [device, setDevice] = useState<DeviceMode>("pc");
  const [ipadLandscape, setIpadLandscape] = useState(false);
  const [isInsidePreview, setIsInsidePreview] = useState(true);
  const [previewUrl, setPreviewUrl] = useState("/");

  useEffect(() => {
    // Hide switcher automatically if already rendered inside an iframe preview
    const insideIframe =
      window.self !== window.top ||
      new URLSearchParams(window.location.search).get("device_preview") === "1";
    setIsInsidePreview(insideIframe);
  }, []);

  const openDevicePreview = (next: DeviceMode) => {
    if (next === "pc") {
      setDevice("pc");
      return;
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("device_preview", "1");
      setPreviewUrl(url.pathname + url.search + url.hash);
    } catch {
      setPreviewUrl("/?device_preview=1");
    }
    setDevice(next);
  };

  // Lock background scroll & support Escape key when viewing Mobile/iPad frame
  useEffect(() => {
    if (device === "pc") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDevice("pc");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [device]);

  if (isInsidePreview) return null;

  const isMobile = device === "mobile";
  const isIpad = device === "ipad";

  const frameWidth = isMobile ? 390 : ipadLandscape ? 1024 : 820;
  const frameHeight = isMobile ? 812 : ipadLandscape ? 740 : 1020;

  return (
    <>
      {/* Floating Liquid Glass Device Switcher Pill (visible on Desktop / Tablet screens) */}
      {device === "pc" && (
        <div className="fixed bottom-4 left-4 z-40 hidden md:block">
          <div
            role="group"
            aria-label="Pilih tampilan perangkat: Mobile, iPad, atau PC"
            className="liquid-glass-pill flex items-center gap-1 rounded-full p-1"
          >
            {[
              { id: "mobile" as const, label: "Mobile", icon: Smartphone },
              { id: "ipad" as const, label: "iPad", icon: Tablet },
              { id: "pc" as const, label: "PC", icon: Monitor },
            ].map((item) => {
              const Icon = item.icon;
              const active = device === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openDevicePreview(item.id)}
                  title={`Tampilan ${item.label}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all",
                    active
                      ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-sky-400 dark:text-[#081020]"
                      : "text-[#6E6E73] hover:bg-white/70 hover:text-[#1D1D1F] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Fullscreen Apple Studio Device Frame Preview (Mobile / iPad) */}
      <AnimatePresence>
        {device !== "pc" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[80] flex flex-col items-center bg-[#EEF3FB]/95 p-3 backdrop-blur-2xl dark:bg-[#060C1A]/95 sm:p-5"
          >
            {/* Top Floating Control Dock */}
            <div className="liquid-glass-nav mb-4 flex flex-wrap items-center justify-center gap-2 rounded-full px-3 py-1.5">
              {[
                {
                  id: "mobile" as const,
                  label: "Mobile",
                  dim: "390px",
                  icon: Smartphone,
                },
                {
                  id: "ipad" as const,
                  label: "iPad",
                  dim: ipadLandscape ? "1024px" : "820px",
                  icon: Tablet,
                },
                {
                  id: "pc" as const,
                  label: "PC (Penuh)",
                  dim: "100%",
                  icon: Monitor,
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = device === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDevicePreview(item.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                      active
                        ? "liquid-glass-btn-primary text-white"
                        : "text-[#424245] hover:bg-white/60 dark:text-slate-200 dark:hover:bg-white/10"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                    <span className="hidden text-[10px] opacity-75 sm:inline">
                      {item.dim}
                    </span>
                  </button>
                );
              })}

              {isIpad && (
                <button
                  type="button"
                  onClick={() => setIpadLandscape((v) => !v)}
                  title="Putar Orientasi iPad (Portrait / Landscape)"
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3 py-1.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-white dark:border-sky-200/20 dark:bg-white/10 dark:text-white"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>{ipadLandscape ? "Landscape" : "Portrait"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setDevice("pc")}
                aria-label="Tutup preview perangkat"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#1D1D1F] transition-colors hover:bg-black/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Hardware Bezel Viewport Stage */}
            <div className="flex w-full flex-1 items-center justify-center overflow-auto pb-2">
              <motion.div
                layout
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  width: `min(${frameWidth}px, 100%)`,
                  height: `min(${frameHeight}px, calc(100vh - 108px))`,
                }}
                className={cn(
                  "relative flex shrink-0 flex-col overflow-hidden bg-[#12141A] shadow-[0_32px_90px_-16px_rgba(2,6,23,0.55)] ring-1 ring-white/25",
                  isMobile
                    ? "rounded-[48px] border-[10px] border-[#1D1F27]"
                    : "rounded-[34px] border-[12px] border-[#1D1F27]"
                )}
              >
                {/* Dynamic Island (Mobile) or Subtle Camera Dot (iPad) */}
                {isMobile ? (
                  <div className="pointer-events-none absolute left-1/2 top-2.5 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black shadow-inner ring-1 ring-white/10" />
                ) : (
                  <div className="pointer-events-none absolute left-1/2 top-1.5 z-20 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-zinc-700" />
                )}

                <iframe
                  key={`${device}-${ipadLandscape ? "land" : "port"}`}
                  src={previewUrl}
                  title={`Preview Tampilan ${isMobile ? "Mobile" : "iPad"}`}
                  className="h-full w-full flex-1 border-0 bg-transparent"
                />

                {/* Bottom Home Indicator Pill */}
                <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 h-1 w-28 -translate-x-1/2 rounded-full bg-black/30 dark:bg-white/30" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
