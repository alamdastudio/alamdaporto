"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "alamda_pwa_install_dismissed_v1";

export function AdminPwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") {
        setDismissed(true);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || "";
    const ios =
      /iPad|iPhone|iPod/.test(ua) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIos(ios);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (isStandalone || dismissed || (!deferredPrompt && !isIos)) {
    return null;
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDismissed(true);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore
    }
  };

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.08] bg-white px-4 py-3 text-xs shadow-sm dark:border-white/10 dark:bg-[#222224]">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: "var(--accent-color)" }}
        >
          <Smartphone className="h-4 w-4" />
        </span>
        <div>
          <p className="font-semibold text-[#1D1D1F] dark:text-white">
            Pasang Aplikasi Admin di HP
          </p>
          {isIos && !deferredPrompt ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#6E6E73] dark:text-zinc-400">
              Tap ikon <Share className="inline h-3 w-3" /> Share di Safari lalu
              pilih <strong>Add to Home Screen</strong>.
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-zinc-400">
              Akses Dashboard Keuangan, Tracking Order, Invoice, dan Portofolio langsung dari layar utama.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Install App
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup banner pasang aplikasi"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#86868B] hover:bg-black/[0.05] dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
