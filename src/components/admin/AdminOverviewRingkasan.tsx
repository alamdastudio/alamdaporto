"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  FileText,
  Wallet,
  Clock,
  ChevronRight,
  Layers,
} from "lucide-react";
import { ClientOrder, Portfolio } from "@/types/database";
import { cn, formatDateId, formatRupiah } from "@/lib/utils";

interface AdminOverviewRingkasanProps {
  orders: ClientOrder[];
  portfolios: Portfolio[];
  brandName: string;
  onOpenNewOrder: () => void;
  onNavigateTab: (
    tab: "projects" | "invoices" | "finance" | "clients" | "portfolios"
  ) => void;
  onOpenInvoice: (order: ClientOrder) => void;
}

const STAGE_PROGRESS: Record<string, number> = {
  baru: 20,
  diproses: 55,
  revisi: 80,
  selesai: 100,
};

function getGreetingId(hour: number): string {
  if (hour < 11) return "Selamat Pagi";
  if (hour < 15) return "Selamat Siang";
  if (hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

export function AdminOverviewRingkasan({
  orders,
  portfolios,
  brandName,
  onOpenNewOrder,
  onNavigateTab,
  onOpenInvoice,
}: AdminOverviewRingkasanProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const metrics = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "dibatalkan");
    const active = valid.filter((o) => o.status !== "selesai");
    const unpaid = valid.filter(
      (o) => o.payment_status !== "lunas" && o.status !== "selesai"
    );
    const paid = valid.filter(
      (o) => o.payment_status === "lunas" || o.status === "selesai"
    );

    const unpaidTotal = unpaid.reduce(
      (s, o) => s + (Number(o.estimated_total) || 0),
      0
    );

    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const monthPaid = paid
      .filter((o) => {
        const d = new Date(o.created_at);
        return d.getMonth() === curMonth && d.getFullYear() === curYear;
      })
      .reduce((s, o) => s + (Number(o.estimated_total) || 0), 0);

    const paidPct =
      valid.length > 0 ? Math.round((paid.length / valid.length) * 100) : 0;

    const avgProgress =
      valid.length > 0
        ? Math.round(
            valid.reduce((s, o) => s + (STAGE_PROGRESS[o.status] || 20), 0) /
              valid.length
          )
        : 0;

    const uniqueUnpaidClients = new Set(
      unpaid.map((o) => (o.client_name || "").trim().toLowerCase())
    ).size;

    const stages = [
      {
        id: "baru",
        label: "Antrean / Baru",
        count: valid.filter((o) => o.status === "baru").length,
        dot: "bg-sky-400",
      },
      {
        id: "diproses",
        label: "Proses Desain",
        count: valid.filter((o) => o.status === "diproses").length,
        dot: "bg-amber-400",
      },
      {
        id: "revisi",
        label: "Preview & Revisi",
        count: valid.filter((o) => o.status === "revisi").length,
        dot: "bg-violet-400",
      },
      {
        id: "selesai",
        label: "Selesai / Arsip",
        count: valid.filter((o) => o.status === "selesai").length,
        dot: "bg-emerald-400",
      },
    ];

    const priorityProjects = [...active]
      .sort((a, b) => {
        if (a.use_fast_track !== b.use_fast_track) {
          return a.use_fast_track ? -1 : 1;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      })
      .slice(0, 4);

    return {
      totalCount: valid.length,
      activeCount: active.length,
      unpaidCount: unpaid.length,
      unpaidTotal,
      monthPaid,
      paidPct,
      avgProgress,
      uniqueUnpaidClients,
      stages,
      priorityProjects,
    };
  }, [orders, now]);

  const timeStr = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const dateStr = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Top 2-Column Hero Grid (Left Summary + Right 3D Studio Status Card) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Greeting, Actions & 2 Financial Hero Cards */}
        <div className="space-y-4 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6E73] dark:text-zinc-400">
              <span>
                {getGreetingId(now.getHours())} · {dateStr}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1D1D1F] dark:bg-white/[0.08] dark:text-zinc-200">
                <Clock className="h-3 w-3" />
                {timeStr}
              </span>
            </div>

            <h1 className="mt-1.5 text-2xl font-bold tracking-[-0.03em] text-[#1D1D1F] dark:text-white sm:text-3xl">
              Ringkasan Studio
            </h1>
            <p className="mt-1 text-sm text-[#6E6E73] dark:text-zinc-400">
              Ada{" "}
              <strong className="font-semibold text-[#1D1D1F] dark:text-white">
                {metrics.activeCount} proyek aktif
              </strong>{" "}
              dan{" "}
              <strong className="font-semibold text-[#1D1D1F] dark:text-white">
                {metrics.unpaidCount} invoice klien
              </strong>{" "}
              yang menunggu pembayaran.
            </p>
          </div>

          {/* Quick Action Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewOrder}
              className="liquid-glass-btn-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Tambah Proyek
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("invoices")}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#222224] dark:text-zinc-100 dark:hover:bg-white/10"
            >
              <FileText className="h-3.5 w-3.5" />
              Invoice ({metrics.unpaidCount})
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("finance")}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#222224] dark:text-zinc-100 dark:hover:bg-white/10"
            >
              <Wallet className="h-3.5 w-3.5" />
              Database Keuangan
            </button>
          </div>

          {/* 2 Hero KPI Cards */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigateTab("invoices")}
              className="group cursor-pointer rounded-2xl border border-black/[0.07] bg-white p-5 text-left transition-all hover:border-black/15 dark:border-white/10 dark:bg-[#222224] dark:hover:border-white/20"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#6E6E73] dark:text-zinc-400">
                  Total Belum Dibayar
                </span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {metrics.unpaidCount} invoice
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[#1D1D1F] dark:text-white">
                {formatRupiah(metrics.unpaidTotal)}
              </p>
              <p className="mt-1.5 text-[11px] text-[#86868B] dark:text-zinc-500">
                {metrics.uniqueUnpaidClients > 0
                  ? `${metrics.uniqueUnpaidClients} klien menunggu pelunasan`
                  : "Semua tagihan lunas"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab("finance")}
              className="group cursor-pointer rounded-2xl border border-black/[0.07] bg-white p-5 text-left transition-all hover:border-black/15 dark:border-white/10 dark:bg-[#222224] dark:hover:border-white/20"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#6E6E73] dark:text-zinc-400">
                  Omset Terbayar Bulan Ini
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {metrics.paidPct}% lunas
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-[#1D1D1F] dark:text-white">
                {formatRupiah(metrics.monthPaid)}
              </p>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#86868B] dark:text-zinc-500">
                <span>Rekap harian s.d. tahunan</span>
                <span
                  className="font-semibold group-hover:underline"
                  style={{ color: "var(--accent-color)" }}
                >
                  Detail →
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Right: Sculptural Studio Status Card (matching Ruma Diary right panel) */}
        <div className="lg:col-span-5">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-black/[0.08] bg-[#161618] p-5 text-white shadow-sm dark:border-white/10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-35 blur-3xl"
              style={{ backgroundColor: "var(--accent-color)" }}
            />

            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-avatar.webp"
                  alt={brandName}
                  className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/15"
                />
                <div>
                  <p className="text-xs font-bold leading-tight text-white">
                    {brandName}
                  </p>
                  <p className="text-[10.5px] text-zinc-400">
                    Feed Carousel &amp; Instastory
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab("portfolios")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10.5px] font-semibold text-zinc-200 transition-colors hover:bg-white/15"
              >
                <Layers className="h-3 w-3" />
                {portfolios.length} Karya
              </button>
            </div>

            {/* Center Visual Stage */}
            <div className="relative my-5 flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-5">
              <div>
                <p className="text-[11px] text-zinc-400">Progres Studio</p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-white">
                  {metrics.avgProgress}%
                </p>
              </div>

              {/* Clean Geometric Orbit Emblem */}
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span
                  className="absolute inset-0 rounded-full border border-white/15"
                  style={{ transform: "rotateX(65deg) rotateZ(20deg)" }}
                />
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-2xl shadow-lg"
                  style={{
                    backgroundColor: "var(--accent-color)",
                    boxShadow: "0 12px 32px -6px var(--accent-color)",
                  }}
                >
                  <Layers className="h-5 w-5 text-white" />
                </span>
              </div>

              <div className="text-right">
                <p className="text-[11px] text-zinc-400">Aktif</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
                  {metrics.activeCount} proyek
                </p>
              </div>
            </div>

            {/* Bottom 3 Mini Stats */}
            <div className="relative grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
                <p className="text-[10px] text-zinc-400">Total</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
                  {metrics.totalCount}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
                <p className="text-[10px] text-zinc-400">Lunas</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-400">
                  {metrics.paidPct}%
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-2.5">
                <p className="text-[10px] text-zinc-400">Tagihan</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-white">
                  {metrics.uniqueUnpaidClients} klien
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Row: Prioritas Proyek Aktif + Distribusi Tahap Produksi */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224] lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
              Prioritas Proyek Aktif
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("projects")}
              className="cursor-pointer text-xs font-semibold hover:underline"
              style={{ color: "var(--accent-color)" }}
            >
              Lihat Semua
            </button>
          </div>

          {metrics.priorityProjects.length === 0 ? (
            <p className="mt-5 text-xs text-[#86868B] dark:text-zinc-500">
              Tidak ada proyek aktif saat ini.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {metrics.priorityProjects.map((o) => {
                const pct = STAGE_PROGRESS[o.status] || 20;
                const isPaid = o.payment_status === "lunas";
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onOpenInvoice(o)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#FBFBFD] p-3.5 text-left transition-colors hover:bg-[#F5F5F7] dark:border-white/[0.07] dark:bg-[#1C1C1E] dark:hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10.5px] font-bold text-[#86868B]">
                          {o.order_code}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            isPaid
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/12 text-rose-600 dark:text-rose-300"
                          )}
                        >
                          {isPaid ? "Lunas" : "Belum Bayar"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-[#1D1D1F] dark:text-white">
                        {o.client_name} · {o.moment_category}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: "var(--accent-color)",
                            }}
                          />
                        </div>
                        <span className="text-[10.5px] font-semibold tabular-nums text-[#86868B]">
                          {pct}%
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-right">
                      <div>
                        <p className="text-xs font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                          {formatRupiah(o.estimated_total)}
                        </p>
                        <p className="text-[10.5px] text-[#86868B]">
                          {formatDateId(o.created_at)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#86868B]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224] lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
              Distribusi Tahap Produksi
            </h2>
            <span className="text-xs tabular-nums text-[#86868B]">
              {metrics.totalCount} proyek
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {metrics.stages.map((st) => {
              const pct =
                metrics.totalCount > 0
                  ? Math.round((st.count / metrics.totalCount) * 100)
                  : 0;
              return (
                <div
                  key={st.id}
                  className="rounded-xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.07] dark:bg-[#1C1C1E]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 truncate font-medium text-[#1D1D1F] dark:text-zinc-200">
                      <span className={cn("h-2 w-2 rounded-full", st.dot)} />
                      {st.label}
                    </span>
                    <span className="font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                      {st.count}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: "var(--accent-color)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
