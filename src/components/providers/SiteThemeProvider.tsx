"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { Sun, Moon, Monitor } from "lucide-react";
import { SiteSettings, ThemeMode } from "@/types/database";
import { cn, darkenHex, hexToRgba, isColorVeryDark, mixHex } from "@/lib/utils";

const THEME_STORAGE_KEY = "daofeed_theme_mode";
const SETTINGS_SYNC_KEY = "alamda_settings_sync";
const SETTINGS_CHANNEL_NAME = "alamda_settings_channel";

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
  const pathname = usePathname();
  const [settings, setSettingsState] = useState<SiteSettings>(initialSettings);
  const [themeMode, setThemeModeState] = useState<ThemeMode>("auto");
  const [isDarkActive, setIsDarkActive] = useState(false);

  useEffect(() => {
    setSettingsState(initialSettings);
  }, [initialSettings]);

  // Wrap setSettings so live updates (e.g., from Admin) broadcast immediately to all open tabs & preview iframes
  const setSettings: React.Dispatch<React.SetStateAction<SiteSettings>> =
    useCallback((updater) => {
      setSettingsState((prev) => {
        const next =
          typeof updater === "function"
            ? (updater as (p: SiteSettings) => SiteSettings)(prev)
            : updater;
        try {
          const payload = JSON.stringify({ settings: next, ts: Date.now() });
          localStorage.setItem(SETTINGS_SYNC_KEY, payload);
          if (typeof BroadcastChannel !== "undefined") {
            const ch = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
            ch.postMessage(next);
            ch.close();
          }
        } catch {
          // Ignore storage / channel errors
        }
        return next;
      });
    }, []);

  // Re-fetch fresh settings from server on route change or tab focus so every page reflects Admin changes immediately
  useEffect(() => {
    let active = true;
    const refreshFromServer = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (!res.ok) return;
        const fresh = (await res.json()) as SiteSettings;
        if (active && fresh && typeof fresh === "object") {
          setSettingsState((prev) =>
            prev.updated_at === fresh.updated_at &&
            prev.dark_neon_color === fresh.dark_neon_color &&
            prev.accent_color === fresh.accent_color
              ? prev
              : fresh
          );
        }
      } catch {
        // Ignore transient network errors
      }
    };

    refreshFromServer();

    const onFocus = () => {
      refreshFromServer();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshFromServer();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname]);

  // Listen for instant cross-tab / iframe theme & settings broadcasts
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SETTINGS_SYNC_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { settings?: SiteSettings };
          if (parsed?.settings) {
            setSettingsState(parsed.settings);
          }
        } catch {
          // Ignore malformed payload
        }
      } else if (e.key === THEME_STORAGE_KEY && e.newValue) {
        if (
          e.newValue === "light" ||
          e.newValue === "dark" ||
          e.newValue === "auto"
        ) {
          setThemeModeState(e.newValue);
        }
      }
    };

    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(SETTINGS_CHANNEL_NAME);
        channel.onmessage = (evt: MessageEvent<SiteSettings>) => {
          if (evt.data && typeof evt.data === "object") {
            setSettingsState(evt.data);
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
    };
  }, []);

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

  // Apply dynamic accent & dark-mode neon CSS variables to :root across ALL pages
  useEffect(() => {
    const rawColor = settings.accent_color || "#0071E3";
    const neonColor = settings.dark_neon_color || "#A855F7";
    const effectiveColor =
      isDarkActive && isColorVeryDark(rawColor) ? neonColor : rawColor;

    const root = document.documentElement;
    root.style.setProperty("--accent-color", effectiveColor);
    root.style.setProperty(
      "--accent-soft",
      hexToRgba(effectiveColor, isDarkActive ? 0.16 : 0.14)
    );
    root.style.setProperty("--accent-hover", darkenHex(effectiveColor, 14));

    // Customizable Dark Mode Neon Glow Tokens (subtle globally, rich on Showcase)
    root.style.setProperty("--neon-color", neonColor);
    root.style.setProperty("--neon-glow-subtle", hexToRgba(neonColor, 0.1));
    root.style.setProperty("--neon-glow-soft", hexToRgba(neonColor, 0.22));
    root.style.setProperty("--neon-glow-showcase", hexToRgba(neonColor, 0.52));
    root.style.setProperty("--neon-border", hexToRgba(neonColor, 0.34));

    // Dynamic Highlighted / Active Card Surface (distinct tinted glass matching Settings color!)
    const highlightSource = isDarkActive ? neonColor : rawColor;
    root.style.setProperty(
      "--highlight-bg-1",
      hexToRgba(
        mixHex(highlightSource, isDarkActive ? "#18181B" : "#141418", isDarkActive ? 0.48 : 0.56),
        isDarkActive ? 0.92 : 0.95
      )
    );
    root.style.setProperty(
      "--highlight-bg-2",
      hexToRgba(
        mixHex(highlightSource, isDarkActive ? "#141417" : "#101014", isDarkActive ? 0.3 : 0.36),
        isDarkActive ? 0.9 : 0.94
      )
    );
    root.style.setProperty(
      "--highlight-bg-3",
      hexToRgba(
        mixHex(highlightSource, isDarkActive ? "#18181B" : "#141418", isDarkActive ? 0.42 : 0.48),
        isDarkActive ? 0.93 : 0.96
      )
    );
    root.style.setProperty(
      "--highlight-sheen",
      hexToRgba(highlightSource, 0.28)
    );
    root.style.setProperty(
      "--highlight-border",
      hexToRgba(highlightSource, isDarkActive ? 0.55 : 0.5)
    );
    root.style.setProperty(
      "--highlight-glow",
      hexToRgba(highlightSource, isDarkActive ? 0.28 : 0.24)
    );
  }, [settings.accent_color, settings.dark_neon_color, isDarkActive]);

  return (
    <SiteSettingsContext.Provider
      value={{ settings, setSettings, themeMode, setThemeMode }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function ThemeModeToggle({
  compact = false,
  vertical = false,
  fullWidth = false,
}: {
  compact?: boolean;
  vertical?: boolean;
  fullWidth?: boolean;
}) {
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
      className={cn(
        "liquid-glass-pill items-center rounded-full",
        vertical
          ? "inline-flex flex-col gap-1 p-1"
          : fullWidth
          ? "grid w-full grid-cols-3 gap-0.5 p-1"
          : "inline-flex gap-1 p-1"
      )}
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
            aria-label={`Tema ${opt.label}`}
            aria-pressed={active}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]/60",
              vertical || compact
                ? "h-7 w-7"
                : fullWidth
                ? "w-full px-1.5 py-1.5 text-[10.5px] font-semibold"
                : "px-3 py-1.5 text-[11px] font-semibold",
              active
                ? "bg-white/95 text-[#1D1D1F] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_2px_8px_rgba(15,23,42,0.12)] dark:bg-white/15 dark:text-white dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {!compact && !vertical && <span className="truncate">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
