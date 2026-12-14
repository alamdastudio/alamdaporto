"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Phone,
  Instagram,
  Music2,
  Download,
  Plus,
  FileText,
  Users,
} from "lucide-react";
import { ClientOrder } from "@/types/database";
import { buildWhatsAppUrl, cn, formatDateId, formatRupiah } from "@/lib/utils";

interface AdminClientDatabaseProps {
  orders: ClientOrder[];
  onOpenNewOrder: () => void;
  onOpenInvoice: (order: ClientOrder) => void;
}

interface AggregatedClient {
  key: string;
  name: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  lastCategory: string;
  lastDetail: string;
  totalOrders: number;
  totalOmset: number;
  totalPaid: number;
  totalUnpaid: number;
  lastOrderDate: string;
  latestOrder: ClientOrder;
}

function cleanHandle(raw?: string | null): string {
  const s = (raw || "").trim();
  if (!s || s === "-") return "";
  return s.startsWith("@") ? s : `@${s}`;
}

export function AdminClientDatabase({
  orders,
  onOpenNewOrder,
  onOpenInvoice,
}: AdminClientDatabaseProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unpaid" | "repeat">("all");

  const clients = useMemo<AggregatedClient[]>(() => {
    const map = new Map<string, AggregatedClient>();
    const sorted = [...orders].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    for (const o of sorted) {
      if (o.status === "dibatalkan") continue;
      const name = (o.client_name || "Klien").trim();
      const wa = (o.client_whatsapp || "").trim();
      const ig = cleanHandle(o.instagram_username);
      const tt = cleanHandle(o.tiktok_username);
      const key =
        wa.replace(/\D/g, "").slice(-10) ||
        ig.toLowerCase() ||
        name.toLowerCase();

      const amt = Number(o.estimated_total) || 0;
      const isPaid = o.payment_status === "lunas" || o.status === "selesai";
      const detailVal =
        Object.values(o.moment_details || {}).find((v) => v && v.trim()) || "";

      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          name,
          whatsapp: wa,
          instagram: ig,
          tiktok: tt,
          lastCategory: o.moment_category || "Lainnya",
          lastDetail: detailVal,
          totalOrders: 1,
          totalOmset: amt,
          totalPaid: isPaid ? amt : 0,
          totalUnpaid: isPaid ? 0 : amt,
          lastOrderDate: o.created_at,
          latestOrder: o,
        });
      } else {
        existing.totalOrders += 1;
        existing.totalOmset += amt;
        if (isPaid) existing.totalPaid += amt;
        else existing.totalUnpaid += amt;
        if (!existing.whatsapp && wa) existing.whatsapp = wa;
        if (!existing.instagram && ig) existing.instagram = ig;
        if (!existing.tiktok && tt) existing.tiktok = tt;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalOmset - a.totalOmset);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter === "unpaid" && c.totalUnpaid <= 0) return false;
      if (filter === "repeat" && c.totalOrders < 2) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q) ||
        c.instagram.toLowerCase().includes(q) ||
        c.tiktok.toLowerCase().includes(q) ||
        c.lastCategory.toLowerCase().includes(q) ||
        c.lastDetail.toLowerCase().includes(q)
      );
    });
  }, [clients, query, filter]);

  const handleExportCsv = () => {
    const header = [
      "Nama Klien",
      "Nomor WhatsApp",
      "Instagram",
      "TikTok",
      "Tema Terakhir",
      "Detail/Lokasi",
      "Jumlah Order",
      "Total Omset",
      "Lunas",
      "Piutang",
    ];
    const rows = filtered.map((c) => [
      c.name,
      c.whatsapp || "-",
      c.instagram || "-",
      c.tiktok || "-",
      c.lastCategory,
      c.lastDetail || "-",
      String(c.totalOrders),
      String(c.totalOmset),
      String(c.totalPaid),
      String(c.totalUnpaid),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `database-klien-alamda-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1D1D1F] dark:text-white sm:text-lg">
            Database Klien ({clients.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-black/10 disabled:opacity-40 dark:border-white/10 dark:bg-[#1C1C1E] dark:text-zinc-200 dark:hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenNewOrder}
            className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Order / Klien
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, nomor WA, @instagram, @tiktok, atau lokasi..."
            className="w-full rounded-full border border-black/10 bg-white py-2.5 pl-10 pr-4 text-xs text-[#1D1D1F] outline-none focus:border-black/25 dark:border-white/10 dark:bg-[#222224] dark:text-white"
          />
        </div>

        <div className="inline-flex rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]">
          {[
            { id: "all" as const, label: `Semua (${clients.length})` },
            {
              id: "unpaid" as const,
              label: `Piutang (${clients.filter((c) => c.totalUnpaid > 0).length})`,
            },
            {
              id: "repeat" as const,
              label: `Repeat (${clients.filter((c) => c.totalOrders >= 2).length})`,
            },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                filter === f.id
                  ? "bg-white text-[#1D1D1F] shadow-sm dark:bg-[#2C2C2E] dark:text-white"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-[#222224]">
          <Users className="mx-auto h-8 w-8 text-[#86868B]" />
          <p className="mt-2 text-sm font-semibold text-[#1D1D1F] dark:text-white">
            Belum ada data klien yang cocok
          </p>
          <p className="mt-1 text-xs text-[#6E6E73] dark:text-zinc-400">
            Tambahkan order baru atau tunggu pesanan masuk dari formulir web.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List (< lg) */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((c) => (
              <div
                key={c.key}
                className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1D1D1F] dark:text-white">
                      {c.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-zinc-400">
                      {c.lastCategory}
                      {c.lastDetail ? ` · ${c.lastDetail}` : ""}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                      {formatRupiah(c.totalOmset)}
                    </p>
                    <p className="text-[10.5px] font-medium text-[#86868B]">
                      {c.totalOrders} order
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-[11.5px] text-[#424245] dark:text-zinc-300">
                  {c.whatsapp && (
                    <a
                      href={buildWhatsAppUrl(
                        c.whatsapp,
                        `Halo Kak ${c.name}, dari ALAMDA CREACTIVE STUDIO.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <Phone className="h-3 w-3" />
                      {c.whatsapp}
                    </a>
                  )}
                  {c.instagram && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 dark:bg-white/[0.08]">
                      <Instagram className="h-3 w-3 text-pink-500" />
                      {c.instagram}
                    </span>
                  )}
                  {c.tiktok && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 dark:bg-white/[0.08]">
                      <Music2 className="h-3 w-3" />
                      {c.tiktok}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-2.5 dark:border-white/[0.08]">
                  <span
                    className={cn(
                      "text-[11px] font-semibold",
                      c.totalUnpaid > 0
                        ? "text-rose-500"
                        : "text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {c.totalUnpaid > 0
                      ? `Piutang ${formatRupiah(c.totalUnpaid)}`
                      : "Semua Lunas"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(c.latestOrder)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/10 px-3 py-1 text-[11px] font-semibold text-[#1D1D1F] dark:border-white/15 dark:text-zinc-200"
                  >
                    <FileText className="h-3 w-3" />
                    Invoice Terakhir
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (lg+) */}
          <div className="hidden overflow-hidden rounded-2xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#222224] lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/[0.06] bg-[#F5F5F7] text-[10.5px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:border-white/10 dark:bg-[#1C1C1E] dark:text-zinc-400">
                    <th className="px-4 py-3">Nama Klien</th>
                    <th className="px-3 py-3">WhatsApp</th>
                    <th className="px-3 py-3">IG / TikTok</th>
                    <th className="px-3 py-3">Tema &amp; Lokasi</th>
                    <th className="px-3 py-3 text-center">Order</th>
                    <th className="px-3 py-3 text-right">Total Omset</th>
                    <th className="px-3 py-3 text-right">Status Bayar</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {filtered.map((c) => (
                    <tr
                      key={c.key}
                      className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1D1D1F] dark:text-white">
                          {c.name}
                        </p>
                        <p className="text-[10.5px] text-[#86868B]">
                          Terakhir {formatDateId(c.lastOrderDate)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {c.whatsapp ? (
                          <a
                            href={buildWhatsAppUrl(
                              c.whatsapp,
                              `Halo Kak ${c.name}, dari ALAMDA CREACTIVE STUDIO.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                          >
                            <Phone className="h-3 w-3" />
                            {c.whatsapp}
                          </a>
                        ) : (
                          <span className="text-[#86868B]">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="space-y-0.5">
                          {c.instagram && (
                            <p className="flex items-center gap-1 text-[#1D1D1F] dark:text-zinc-200">
                              <Instagram className="h-3 w-3 text-pink-500" />
                              {c.instagram}
                            </p>
                          )}
                          {c.tiktok && (
                            <p className="flex items-center gap-1 text-[#6E6E73] dark:text-zinc-400">
                              <Music2 className="h-3 w-3" />
                              {c.tiktok}
                            </p>
                          )}
                          {!c.instagram && !c.tiktok && (
                            <span className="text-[#86868B]">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-[#1D1D1F] dark:text-zinc-200">
                          {c.lastCategory}
                        </p>
                        {c.lastDetail && (
                          <p className="max-w-[180px] truncate text-[11px] text-[#86868B]">
                            {c.lastDetail}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-semibold tabular-nums text-[#1D1D1F] dark:text-white">
                        {c.totalOrders}
                      </td>
                      <td className="px-3 py-3 text-right font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                        {formatRupiah(c.totalOmset)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {c.totalUnpaid > 0 ? (
                          <span className="inline-flex rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                            Piutang {formatRupiah(c.totalUnpaid)}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Lunas
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenInvoice(c.latestOrder)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11px] font-semibold text-[#1D1D1F] transition-colors hover:bg-black/[0.05] dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
                        >
                          <FileText className="h-3 w-3" />
                          Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
