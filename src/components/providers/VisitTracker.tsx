"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { VisitDeviceType } from "@/types/database";

const VISITOR_ID_KEY = "alamda_visitor_id";

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const next = `v-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 9)}`;
    localStorage.setItem(VISITOR_ID_KEY, next);
    return next;
  } catch {
    return `v-${Date.now().toString(36)}`;
  }
}

function detectDeviceType(): VisitDeviceType {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    // Skip admin pages and device preview iframes so stats reflect genuine public visits
    if (pathname.startsWith("/admin")) return;
    try {
      if (
        window.self !== window.top ||
        new URLSearchParams(window.location.search).get("device_preview") === "1"
      ) {
        return;
      }
    } catch {
      return;
    }

    const visitorId = getOrCreateVisitorId();
    const device = detectDeviceType();

    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        visitor_id: visitorId,
        device,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
