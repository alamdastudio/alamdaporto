"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bell, X, ArrowRight } from "lucide-react";
import { ClientOrder } from "@/types/database";
import { formatRupiah } from "@/lib/utils";

interface AdminOrderNotifierProps {
  initialOrders: ClientOrder[];
  onOrdersUpdated?: (orders: ClientOrder[]) => void;
  onOpenProjects?: () => void;
}

export function AdminOrderNotifier({
  initialOrders,
  onOrdersUpdated,
  onOpenProjects,
}: AdminOrderNotifierProps) {
  const knownIdsRef = useRef<Set<string>>(
    new Set(initialOrders.map((o) => o.id))
  );
  const [incomingOrder, setIncomingOrder] = useState<ClientOrder | null>(null);

  useEffect(() => {
    initialOrders.forEach((o) => knownIdsRef.current.add(o.id));
  }, [initialOrders]);

  useEffect(() => {
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (!res.ok || !active) return;
        const latest = (await res.json()) as ClientOrder[];
        if (!Array.isArray(latest) || !active) return;

        const newlyArrived = latest.find(
          (o) => !knownIdsRef.current.has(o.id)
        );
        latest.forEach((o) => knownIdsRef.current.add(o.id));

        if (newlyArrived) {
          setIncomingOrder(newlyArrived);
          onOrdersUpdated?.(latest);

          // Optional Browser Notification if Admin granted permission
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            try {
              new Notification(`Order Baru: ${newlyArrived.client_name}`, {
                body: `${newlyArrived.order_code} · ${newlyArrived.moment_category} · ${formatRupiah(
                  newlyArrived.estimated_total
                )}`,
                icon: "/images/logo/daofeed-avatar.webp",
              });
            } catch {
              // Ignore if blocked by mobile webview
            }
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void poll();
      }
    }, 25000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [onOrdersUpdated]);

  if (!incomingOrder) return null;

  return (
    <div className="fixed bottom-20 right-4 z-[70] w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-black/10 bg-white p-4 shadow-2xl dark:border-white/15 dark:bg-[#1C1C20] lg:bottom-6 lg:right-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <Bell className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Order Baru Masuk
          </p>
          <p className="mt-0.5 truncate text-sm font-bold text-[#1D1D1F] dark:text-white">
            {incomingOrder.client_name} · {incomingOrder.order_code}
          </p>
          <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-zinc-400">
            {incomingOrder.moment_category} ·{" "}
            {formatRupiah(incomingOrder.estimated_total)}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenProjects?.();
                setIncomingOrder(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#1D1D1F] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-[#1D1D1F]"
            >
              Lihat Proyek
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIncomingOrder(null)}
              className="cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
            >
              Tutup
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIncomingOrder(null)}
          aria-label="Tutup notifikasi"
          className="cursor-pointer rounded-full p-1 text-[#86868B] hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
