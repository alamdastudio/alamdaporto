"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { SiteSettings, ThemeMode } from "@/types/database";
import { cn, darkenHex, hexToRgba, isColorVeryDark } from "@/lib/utils";

const THEME_STORAGE_KEY = "daofeed_theme_mode";

interface SiteSettingsContextValue {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

export function useSiteSettings() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error("useSiteSettings must be used within SiteThemeProvider");
  }
  return ctx;
}

export function SiteThemeProvider({
  initialSettings,
  children,
}: {
  initialSettings: SiteSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [themeMode, setThemeModeState] = useState<ThemeMode>("auto");
  const [isDarkActive, setIsDarkActive] = useState(false);

  useEffect(() => {
    setSettings(initialSettings);
  }, [initialSettings]);

  // Read saved theme mode on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
      if (saved === "light" || saved === "dark" || saved === "auto") {
        setThemeModeState(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore
    }
  };

  // Apply light / dark / auto theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const shouldBeDark =
        themeMode === "dark" || (themeMode === "auto" && media.matches);
      root.classList.toggle("dark", shouldBeDark);
      setIsDarkActive(shouldBeDark);
    };

    applyTheme();
    const onChange = () => {
      if (themeMode === "auto") applyTheme();
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themeMode]);

  // Apply dynamic accent color CSS variables to :root
  // In Dark Mode, automatically elevate near-black accents (like #1D1D1F) to luminous Apple Sapphire Blue (#2997FF)
  useEffect(() => {
    const rawColor = settings.accent_color || "#0071E3";
    const effectiveColor =
      isDarkActive && isColorVeryDark(rawColor) ? "#2997FF" : rawColor;
    const root = document.documentElement;
    root.style.setProperty("--accent-color", effectiveColor);
    root.style.setProperty(
      "--accent-soft",
      hexToRgba(effectiveColor, isDarkActive ? 0.18 : 0.14)
    );
    root.style.setProperty("--accent-hover", darkenHex(effectiveColor, 14));
  }, [settings.accent_color, isDarkActive]);

  return (
    <SiteSettingsContext.Provider
      value={{ settings, setSettings, themeMode, setThemeMode }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function ThemeModeToggle({ compact = false }: { compact?: boolean }) {
  const { themeMode, setThemeMode } = useSiteSettings();

  const options: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
    { value: "auto", label: "Auto", icon: Monitor },
  ];

  return (
    <div
      role="group"
      aria-label="Pilih tema tampilan"
      className="liquid-glass-pill inline-flex items-center rounded-full p-0.5"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = themeMode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setThemeMode(opt.value)}
            title={`Tema ${opt.label}`}
            className={cn(
              "inline-flex items-center justify-center gap-1 rounded-full transition-all duration-200",
              compact ? "h-7 w-7" : "px-2.5 py-1 text-[11px] font-semibold",
              active
                ? "bg-white/95 text-[#1D1D1F] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_8px_rgba(15,23,42,0.12)] dark:bg-sky-400/25 dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_10px_rgba(41,151,255,0.28)]"
                : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-slate-300 dark:hover:text-white"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
