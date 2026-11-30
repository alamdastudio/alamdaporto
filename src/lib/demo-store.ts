"use client";

import {
  DEFAULT_SETTINGS,
  DUMMY_PORTFOLIOS,
  DUMMY_TESTIMONIALS,
} from "@/data/dummy-data";
import { Portfolio, SiteSettings, Testimonial } from "@/types/database";

const PORTFOLIOS_KEY = "daofeed_demo_portfolios_v2";
const SETTINGS_KEY = "daofeed_demo_settings_v3";
const TESTIMONIALS_KEY = "daofeed_demo_testimonials_v3";
const DEMO_AUTH_KEY = "daofeed_demo_admin_session_v1";

export function getDemoPortfolios(): Portfolio[] {
  if (typeof window === "undefined") return DUMMY_PORTFOLIOS;
  try {
    const raw = localStorage.getItem(PORTFOLIOS_KEY);
    if (!raw) return DUMMY_PORTFOLIOS;
    const parsed = JSON.parse(raw) as Portfolio[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DUMMY_PORTFOLIOS;
  } catch {
    return DUMMY_PORTFOLIOS;
  }
}

export function saveDemoPortfolios(items: Portfolio[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PORTFOLIOS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("daofeed-data-updated"));
}

export function getDemoSettings(): SiteSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SiteSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveDemoSettings(settings: SiteSettings) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event("daofeed-data-updated"));
}

export function getDemoTestimonials(): Testimonial[] {
  if (typeof window === "undefined") return DUMMY_TESTIMONIALS;
  try {
    const raw = localStorage.getItem(TESTIMONIALS_KEY);
    if (!raw) return DUMMY_TESTIMONIALS;
    const parsed = JSON.parse(raw) as Testimonial[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DUMMY_TESTIMONIALS;
  } catch {
    return DUMMY_TESTIMONIALS;
  }
}

export function saveDemoTestimonials(items: Testimonial[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TESTIMONIALS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("daofeed-data-updated"));
}

export function isDemoAdminLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(DEMO_AUTH_KEY) === "authenticated";
}

export function setDemoAdminSession(loggedIn: boolean) {
  if (typeof window === "undefined") return;
  if (loggedIn) {
    localStorage.setItem(DEMO_AUTH_KEY, "authenticated");
  } else {
    localStorage.removeItem(DEMO_AUTH_KEY);
  }
}
