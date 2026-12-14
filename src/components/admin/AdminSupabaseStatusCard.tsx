"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Cloud, RefreshCw, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface StorageStatusPayload {
  mode: string;
  configured: boolean;
  connected: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRole: boolean;
  detectedKeys?: string[];
  counts?: {
    portfolios: number;
    orders: number;
    settings: number;
  };
  error?: string;
  message: string;
}

export function AdminSupabaseStatusCard() {
  const [status, setStatus] = useState<StorageStatusPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/storage-status", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as StorageStatusPayload;
        setStatus(data);
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  return (
    <div className="rounded-[24px] border border-black/[0.07] bg-white p-5 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] lg:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
              status?.connected
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
            )}
          >
            {status?.connected ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : status ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <Cloud className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
              Status Koneksi Database (Supabase)
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
              {loading
                ? "Memeriksa koneksi database..."
                : status?.message || "Status belum tersedia"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void checkStatus()}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-black/[0.06] disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/10"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Cek Ulang
        </button>
      </div>

      {status && (
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] font-medium">
          <span
            className={cn(
              "rounded-full px-2.5 py-1",
              status.hasUrl
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
            )}
          >
            URL: {status.hasUrl ? "Terdeteksi" : "Belum Ada"}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-1",
              status.hasAnonKey
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
            )}
          >
            Public Key: {status.hasAnonKey ? "Terdeteksi" : "Belum Ada"}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-1",
              status.hasServiceRole
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
            )}
          >
            Service Role: {status.hasServiceRole ? "Aktif" : "Opsional"}
          </span>
          {status.connected && status.counts && (
            <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[#424245] dark:bg-white/[0.08] dark:text-zinc-300">
              {status.counts.portfolios} Portofolio · {status.counts.orders} Proyek
            </span>
          )}
        </div>
      )}
    </div>
  );
}
