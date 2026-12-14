"use client";

import React, { useMemo, useState } from "react";
import {
  TrendingUp,
  Wallet,
  AlertCircle,
  Calendar,
  CalendarDays,
  BarChart3,
  MapPin,
  Award,
  Plus,
} from "lucide-react";
import { ClientOrder } from "@/types/database";
import { cn } from "@/lib/utils";

interface AdminFinancialAnalyticsProps {
  orders: ClientOrder[];
  onOpenNewOrder: () => void;
}

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const DONUT_COLORS = [
  "#0F4C5C",
  "#F97316",
  "#2563EB",
  "#10B981",
  "#A855F7",
  "#EC4899",
];

function formatRp(amount: number): string {
  return (
    "Rp" +
    new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
      Math.max(0, Math.round(amount))
    )
  );
}

function isOrderPaid(order: ClientOrder): boolean {
  return order.payment_status === "lunas" || order.status === "selesai";
}

function extractDestination(order: ClientOrder): string | null {
  const details = order.moment_details || {};
  const priorityKeys = [
    "gunung",
    "lokasi",
    "destinasi",
    "tempat",
    "venue",
    "kampus",
    "kafe",
    "kota",
    "acara",
    "pantai",
    "rute",
  ];
  for (const key of priorityKeys) {
    for (const [k, v] of Object.entries(details)) {
      if (k.toLowerCase().includes(key) && v && v.trim()) {
        return v.trim();
      }
    }
  }
  const firstVal = Object.values(details).find((v) => v && v.trim());
  return firstVal ? firstVal.trim() : null;
}

export function AdminFinancialAnalytics({
  orders,
  onOpenNewOrder,
}: AdminFinancialAnalyticsProps) {
  const now = new Date();
  const currentYear = now.getFullYear();

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear]);
    for (const o of orders) {
      const d = new Date(o.created_at);
      if (!Number.isNaN(d.getTime())) set.add(d.getFullYear());
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [orders, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Exclude cancelled orders from financial totals
  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== "dibatalkan"),
    [orders]
  );

  const yearOrders = useMemo(
    () =>
      activeOrders.filter((o) => {
        const d = new Date(o.created_at);
        return !Number.isNaN(d.getTime()) && d.getFullYear() === selectedYear;
      }),
    [activeOrders, selectedYear]
  );

  // KPI Metrics
  const kpis = useMemo(() => {
    const todayStr = now.toISOString().slice(0, 10);
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    startOfWeek.setDate(now.getDate() + diffToMon);
    startOfWeek.setHours(0, 0, 0, 0);

    let todayTotal = 0;
    let todayCount = 0;
    let weekTotal = 0;
    let weekCount = 0;
    let monthTotal = 0;
    let monthCount = 0;
    let yearTotal = 0;
    let yearCount = 0;
    let paidTotal = 0;
    let paidCount = 0;
    let unpaidTotal = 0;
    let unpaidCount = 0;

    for (const o of activeOrders) {
      const d = new Date(o.created_at);
      if (Number.isNaN(d.getTime())) continue;
      const amt = Number(o.estimated_total) || 0;
      const paid = isOrderPaid(o);

      if (o.created_at.slice(0, 10) === todayStr) {
        todayTotal += amt;
        todayCount += 1;
      }
      if (d >= startOfWeek) {
        weekTotal += amt;
        weekCount += 1;
      }
      if (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth()
      ) {
        monthTotal += amt;
        monthCount += 1;
      }
      if (d.getFullYear() === selectedYear) {
        yearTotal += amt;
        yearCount += 1;
      }
      if (paid) {
        paidTotal += amt;
        paidCount += 1;
      } else {
        unpaidTotal += amt;
        unpaidCount += 1;
      }
    }

    return {
      todayTotal,
      todayCount,
      weekTotal,
      weekCount,
      monthTotal,
      monthCount,
      yearTotal,
      yearCount,
      paidTotal,
      paidCount,
      unpaidTotal,
      unpaidCount,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrders, selectedYear]);

  // Monthly Recap (Jan - Dec)
  const monthlyRows = useMemo(() => {
    const rows = MONTHS_ID.map((month, idx) => ({
      month,
      short: MONTHS_SHORT[idx],
      invoices: 0,
      omset: 0,
      paid: 0,
      unpaid: 0,
      realization: 0,
      cumulative: 0,
    }));

    for (const o of yearOrders) {
      const d = new Date(o.created_at);
      const m = d.getMonth();
      const amt = Number(o.estimated_total) || 0;
      rows[m].invoices += 1;
      rows[m].omset += amt;
      if (isOrderPaid(o)) {
        rows[m].paid += amt;
      } else {
        rows[m].unpaid += amt;
      }
    }

    let running = 0;
    for (const r of rows) {
      running += r.omset;
      r.cumulative = running;
      r.realization = r.omset > 0 ? (r.paid / r.omset) * 100 : 0;
    }

    const totalInvoices = rows.reduce((s, r) => s + r.invoices, 0);
    const totalOmset = rows.reduce((s, r) => s + r.omset, 0);
    const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
    const totalUnpaid = rows.reduce((s, r) => s + r.unpaid, 0);
    const totalRealization = totalOmset > 0 ? (totalPaid / totalOmset) * 100 : 0;
    const maxMonthlyOmset = Math.max(1, ...rows.map((r) => r.omset));

    return {
      rows,
      totalInvoices,
      totalOmset,
      totalPaid,
      totalUnpaid,
      totalRealization,
      maxMonthlyOmset,
    };
  }, [yearOrders]);

  // Category Distribution
  const categoryStats = useMemo(() => {
    const map = new Map<
      string,
      { category: string; orders: number; completed: number }
    >();
    for (const o of activeOrders) {
      const cat = o.moment_category || "Lainnya";
      const cur = map.get(cat) || { category: cat, orders: 0, completed: 0 };
      cur.orders += 1;
      if (o.status === "selesai") cur.completed += 1;
      map.set(cat, cur);
    }
    const list = Array.from(map.values()).sort((a, b) => b.orders - a.orders);
    const total = list.reduce((s, c) => s + c.orders, 0) || 1;
    return list.map((item, idx) => ({
      ...item,
      share: (item.orders / total) * 100,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    }));
  }, [activeOrders]);

  // Top 5 Destinations / Locations
  const topDestinations = useMemo(() => {
    const map = new Map<
      string,
      { name: string; category: string; orders: number; completed: number }
    >();
    for (const o of activeOrders) {
      const dest = extractDestination(o);
      if (!dest) continue;
      const key = dest.toLowerCase();
      const cur = map.get(key) || {
        name: dest,
        category: o.moment_category || "Lainnya",
        orders: 0,
        completed: 0,
      };
      cur.orders += 1;
      if (o.status === "selesai") cur.completed += 1;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);
  }, [activeOrders]);

  // Top Clients Ranking
  const topClients = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        invoices: number;
        omset: number;
        paid: number;
        unpaid: number;
      }
    >();
    for (const o of activeOrders) {
      const name = (o.client_name || "Klien").trim();
      const key = name.toLowerCase();
      const amt = Number(o.estimated_total) || 0;
      const cur = map.get(key) || {
        name,
        invoices: 0,
        omset: 0,
        paid: 0,
        unpaid: 0,
      };
      cur.invoices += 1;
      cur.omset += amt;
      if (isOrderPaid(o)) cur.paid += amt;
      else cur.unpaid += amt;
      map.set(key, cur);
    }
    const list = Array.from(map.values())
      .sort((a, b) => b.omset - a.omset)
      .slice(0, 6);
    const totalTop = list.reduce((s, c) => s + c.omset, 0) || 1;
    return list.map((c) => ({
      ...c,
      share: (c.omset / totalTop) * 100,
    }));
  }, [activeOrders]);

  // Donut SVG geometry
  const donutSegments = useMemo(() => {
    const r = 46;
    const circumference = 2 * Math.PI * r;
    let offset = 0;
    return categoryStats.map((cat) => {
      const dash = (cat.share / 100) * circumference;
      const seg = {
        ...cat,
        dashArray: `${dash} ${circumference - dash}`,
        dashOffset: -offset,
      };
      offset += dash;
      return seg;
    });
  }, [categoryStats]);

  const maxDestOrders = Math.max(1, ...topDestinations.map((d) => d.orders));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E6E73] dark:text-zinc-400">
            Financial Summary &amp; Performance Analytics
          </p>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-white sm:text-xl">
            Ringkasan Omset &amp; Performa Studio
          </h2>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <select
            aria-label="Pilih tahun fiskal"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="rounded-full border border-black/10 bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] outline-none dark:border-white/10 dark:bg-[#1C1C1E] dark:text-white"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                Tahun {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenNewOrder}
            className="liquid-glass-btn-primary inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white sm:flex-none"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Order
          </button>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6E6E73] dark:text-zinc-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>Hari Ini</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRp(kpis.todayTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#86868B] dark:text-zinc-500">
            {kpis.todayCount} transaksi
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6E6E73] dark:text-zinc-400">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Minggu Ini</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRp(kpis.weekTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#86868B] dark:text-zinc-500">
            {kpis.weekCount} inv berjalan
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6E6E73] dark:text-zinc-400">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Bulan Ini</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRp(kpis.monthTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#86868B] dark:text-zinc-500">
            {MONTHS_ID[now.getMonth()]} ({kpis.monthCount} inv)
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6E6E73] dark:text-zinc-400">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Omset {selectedYear}</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRp(kpis.yearTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#86868B] dark:text-zinc-500">
            {kpis.yearCount} tagihan
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 dark:bg-emerald-500/10">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <Wallet className="h-3.5 w-3.5" />
            <span>Kas Diterima</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
            {formatRp(kpis.paidTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700/75 dark:text-emerald-300/75">
            Lunas · {kpis.paidCount} inv
          </p>
        </div>

        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-4 dark:bg-rose-500/10">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Piutang</span>
          </div>
          <p className="mt-2 truncate text-lg font-bold tabular-nums text-rose-600 dark:text-rose-300">
            {formatRp(kpis.unpaidTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-rose-600/75 dark:text-rose-300/75">
            Belum bayar · {kpis.unpaidCount} inv
          </p>
        </div>
      </div>

      {/* Main 2-Column Analytical Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Monthly Recap Table + Bar Chart */}
        <div className="space-y-6 lg:col-span-7">
          {/* Monthly Revenue Recap Table */}
          <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#222224]">
            <div className="border-b border-black/[0.06] px-5 py-3.5 dark:border-white/10">
              <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                Rekapitulasi Pendapatan Bulanan ({selectedYear})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-black/[0.06] bg-[#F5F5F7] text-[10.5px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:border-white/10 dark:bg-[#1C1C1E] dark:text-zinc-400">
                    <th className="px-4 py-2.5">Bulan</th>
                    <th className="px-3 py-2.5 text-center">Inv</th>
                    <th className="px-3 py-2.5 text-right">Omset</th>
                    <th className="px-3 py-2.5 text-right">Lunas</th>
                    <th className="px-3 py-2.5 text-right">Piutang</th>
                    <th className="px-3 py-2.5 text-right">%</th>
                    <th className="px-4 py-2.5 text-right">Akumulasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {monthlyRows.rows.map((r) => (
                    <tr
                      key={r.month}
                      className={cn(
                        "transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]",
                        r.invoices === 0 && "opacity-55"
                      )}
                    >
                      <td className="px-4 py-2 font-medium text-[#1D1D1F] dark:text-zinc-200">
                        {r.month}
                      </td>
                      <td className="px-3 py-2 text-center tabular-nums text-[#6E6E73] dark:text-zinc-400">
                        {r.invoices}
                      </td>
                      <td className="px-3 py-2 text-right font-medium tabular-nums text-[#1D1D1F] dark:text-zinc-100">
                        {formatRp(r.omset)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatRp(r.paid)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-rose-500 dark:text-rose-400">
                        {formatRp(r.unpaid)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-[#6E6E73] dark:text-zinc-400">
                        {r.realization.toFixed(0)}%
                      </td>
                      <td className="px-4 py-2 text-right font-medium tabular-nums text-[#1D1D1F] dark:text-zinc-200">
                        {formatRp(r.cumulative)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-black/10 bg-[#F5F5F7] font-bold text-[#1D1D1F] dark:border-white/15 dark:bg-[#1C1C1E] dark:text-white">
                    <td className="px-4 py-2.5">TOTAL {selectedYear}</td>
                    <td className="px-3 py-2.5 text-center tabular-nums">
                      {monthlyRows.totalInvoices}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatRp(monthlyRows.totalOmset)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatRp(monthlyRows.totalPaid)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-rose-500 dark:text-rose-400">
                      {formatRp(monthlyRows.totalUnpaid)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {monthlyRows.totalRealization.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {formatRp(monthlyRows.totalOmset)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Monthly Trend Bar Chart */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                Tren Omset vs Realisasi Kas ({selectedYear})
              </h3>
              <div className="flex items-center gap-3 text-[11px] font-medium text-[#6E6E73] dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#1E3A5F] dark:bg-sky-400" />
                  Total Omset
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                  Lunas
                </span>
              </div>
            </div>

            <div className="grid h-44 grid-cols-12 items-end gap-1.5 pt-4">
              {monthlyRows.rows.map((r) => {
                const omsetPct = Math.round(
                  (r.omset / monthlyRows.maxMonthlyOmset) * 100
                );
                const paidPct = Math.round(
                  (r.paid / monthlyRows.maxMonthlyOmset) * 100
                );
                return (
                  <div
                    key={r.short}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                    title={`${r.month}: Omset ${formatRp(r.omset)}, Lunas ${formatRp(r.paid)}`}
                  >
                    <div className="flex h-36 w-full items-end justify-center gap-0.5">
                      <div
                        className="w-2.5 rounded-t bg-[#1E3A5F] transition-all dark:bg-sky-400 sm:w-3"
                        style={{ height: `${Math.max(r.omset > 0 ? 6 : 2, omsetPct)}%` }}
                      />
                      <div
                        className="w-2.5 rounded-t bg-emerald-500 transition-all sm:w-3"
                        style={{ height: `${Math.max(r.paid > 0 ? 6 : 2, paidPct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[#86868B] dark:text-zinc-500">
                      {r.short}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Category Distribution + Top Destinations + Top Clients */}
        <div className="space-y-6 lg:col-span-5">
          {/* Category Distribution + Donut */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224]">
            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
              Distribusi Tema Pesanan
            </h3>

            {categoryStats.length === 0 ? (
              <p className="mt-4 text-xs text-[#86868B] dark:text-zinc-500">
                Belum ada pesanan masuk.
              </p>
            ) : (
              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <svg
                  viewBox="0 0 120 120"
                  className="h-32 w-32 shrink-0 -rotate-90"
                  aria-label="Proporsi kategori pesanan"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="16"
                    className="text-black/[0.06] dark:text-white/[0.08]"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.category}
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>

                <div className="w-full space-y-2">
                  {categoryStats.slice(0, 6).map((cat) => (
                    <div
                      key={cat.category}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate font-medium text-[#1D1D1F] dark:text-zinc-200">
                          {cat.category}
                        </span>
                      </div>
                      <span className="shrink-0 tabular-nums text-[#6E6E73] dark:text-zinc-400">
                        {cat.orders} ({cat.share.toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Top 5 Destinations */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#6E6E73] dark:text-zinc-400" />
              <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                Top 5 Destinasi &amp; Lokasi Terfavorit
              </h3>
            </div>

            {topDestinations.length === 0 ? (
              <p className="mt-3 text-xs text-[#86868B] dark:text-zinc-500">
                Belum ada data lokasi.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {topDestinations.map((dest, idx) => (
                  <div key={dest.name}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#1D1D1F] dark:text-zinc-100">
                        {idx + 1}. {dest.name}
                      </span>
                      <span className="shrink-0 tabular-nums text-[#6E6E73] dark:text-zinc-400">
                        {dest.orders} order
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(12, (dest.orders / maxDestOrders) * 100)}%`,
                          backgroundColor: "var(--accent-color)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Clients Ranking */}
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-[#222224]">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-500" />
              <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                Peringkat Kontribusi Klien
              </h3>
            </div>

            {topClients.length === 0 ? (
              <p className="mt-3 text-xs text-[#86868B] dark:text-zinc-500">
                Belum ada data klien.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {topClients.map((c, idx) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F5F5F7] text-[11px] font-bold text-[#1D1D1F] dark:bg-white/10 dark:text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#1D1D1F] dark:text-zinc-100">
                          {c.name}
                        </p>
                        <p className="text-[11px] text-[#86868B] dark:text-zinc-400">
                          {c.invoices} invoice · {c.share.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                        {formatRp(c.omset)}
                      </p>
                      {c.unpaid > 0 ? (
                        <p className="text-[10.5px] font-medium tabular-nums text-rose-500">
                          Sisa {formatRp(c.unpaid)}
                        </p>
                      ) : (
                        <p className="text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                          Lunas
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
