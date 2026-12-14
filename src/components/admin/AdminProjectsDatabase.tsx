"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Plus,
  FileText,
  Phone,
  FolderOpen,
  CheckCircle2,
  Archive,
  Clock,
  Trash2,
  Loader2,
  LayoutGrid,
  Table2,
} from "lucide-react";
import { ClientOrder, OrderStatus } from "@/types/database";
import { buildWhatsAppUrl, cn, formatDateId, formatRupiah } from "@/lib/utils";

interface AdminProjectsDatabaseProps {
  orders: ClientOrder[];
  onOrderUpdated: (updated: ClientOrder) => void;
  onOrderDeleted: (orderId: string) => void;
  onOpenNewOrder: () => void;
  onOpenInvoice: (order: ClientOrder) => void;
}

const STAGES: { id: OrderStatus; label: string }[] = [
  { id: "baru", label: "Baru" },
  { id: "diproses", label: "Proses Desain" },
  { id: "revisi", label: "Revisi" },
  { id: "selesai", label: "Selesai" },
];

export function AdminProjectsDatabase({
  orders,
  onOrderUpdated,
  onOrderDeleted,
  onOpenNewOrder,
  onOpenInvoice,
}: AdminProjectsDatabaseProps) {
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [scope, setScope] = useState<"all" | "active" | "revisi" | "archive">(
    "all"
  );
  const [payFilter, setPayFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "dibatalkan");
    return {
      all: valid.length,
      active: valid.filter((o) => o.status !== "selesai").length,
      revisi: valid.filter((o) => o.status === "revisi").length,
      archive: valid.filter((o) => o.status === "selesai").length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...orders]
      .filter((o) => o.status !== "dibatalkan")
      .filter((o) => {
        const isPaid = o.payment_status === "lunas" || o.status === "selesai";
        if (scope === "active" && o.status === "selesai") return false;
        if (scope === "revisi" && o.status !== "revisi") return false;
        if (scope === "archive" && o.status !== "selesai") return false;
        if (payFilter === "paid" && !isPaid) return false;
        if (payFilter === "unpaid" && isPaid) return false;
        if (!q) return true;
        const details = Object.values(o.moment_details || {}).join(" ");
        return (
          o.client_name.toLowerCase().includes(q) ||
          o.order_code.toLowerCase().includes(q) ||
          (o.moment_category || "").toLowerCase().includes(q) ||
          details.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [orders, scope, payFilter, query]);

  const patchOrder = async (
    order: ClientOrder,
    payload: Partial<ClientOrder>
  ) => {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = (await res.json()) as ClientOrder;
        onOrderUpdated(updated);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (order: ClientOrder) => {
    if (
      !window.confirm(`Hapus proyek ${order.order_code} (${order.client_name})?`)
    ) {
      return;
    }
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
      if (res.ok) {
        onOrderDeleted(order.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Row (matching Ruma Diary Proyek screen) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
            {counts.active} aktif · {counts.all} total proyek
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-[-0.03em] text-[#1D1D1F] dark:text-white sm:text-3xl">
            Proyek
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#222224]">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "kanban"
                  ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                  : "text-[#6E6E73] dark:text-zinc-400"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                viewMode === "table"
                  ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                  : "text-[#6E6E73] dark:text-zinc-400"
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              Tabel
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewOrder}
            className="liquid-glass-btn-primary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Proyek
          </button>
        </div>
      </div>

      {/* Scope Tabs + Search + Payment Filter */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar inline-flex items-center gap-1 overflow-x-auto rounded-xl border border-black/[0.08] bg-white p-1 dark:border-white/10 dark:bg-[#222224]">
          {[
            { id: "all" as const, label: "Semua", count: counts.all },
            { id: "active" as const, label: "Aktif", count: counts.active },
            { id: "revisi" as const, label: "Revisi", count: counts.revisi },
            { id: "archive" as const, label: "Selesai", count: counts.archive },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                scope === tab.id
                  ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums opacity-70">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2 lg:max-w-xl">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari proyek, ID, tema, klien, atau lokasi..."
              className="w-full rounded-xl border border-black/10 bg-white py-2 pl-10 pr-4 text-xs text-[#1D1D1F] outline-none focus:border-black/25 dark:border-white/10 dark:bg-[#222224] dark:text-white"
            />
          </div>

          <select
            aria-label="Filter status bayar"
            value={payFilter}
            onChange={(e) =>
              setPayFilter(e.target.value as "all" | "paid" | "unpaid")
            }
            className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-[#1D1D1F] outline-none dark:border-white/10 dark:bg-[#222224] dark:text-white"
          >
            <option value="all">Semua Bayar</option>
            <option value="unpaid">Belum Bayar</option>
            <option value="paid">Lunas</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-[#222224]">
          {scope === "archive" ? (
            <Archive className="mx-auto h-8 w-8 text-[#86868B]" />
          ) : (
            <Clock className="mx-auto h-8 w-8 text-[#86868B]" />
          )}
          <p className="mt-2 text-sm font-semibold text-[#1D1D1F] dark:text-white">
            Belum ada proyek di tampilan ini
          </p>
        </div>
      ) : viewMode === "kanban" ? (
        /* KANBAN VIEW (4 columns: Baru -> Desain -> Revisi -> Selesai) */
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.map((stage) => {
            const colOrders = filtered.filter((o) => o.status === stage.id);
            return (
              <div
                key={stage.id}
                className="flex flex-col rounded-2xl border border-black/[0.06] bg-white/70 p-3 dark:border-white/10 dark:bg-[#1E1E20]"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                    {stage.label}
                  </span>
                  <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#6E6E73] dark:bg-white/10 dark:text-zinc-300">
                    {colOrders.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colOrders.map((order) => {
                    const isPaid =
                      order.payment_status === "lunas" ||
                      order.status === "selesai";
                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-black/[0.06] bg-white p-3.5 dark:border-white/10 dark:bg-[#242426]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10.5px] font-bold text-[#86868B]">
                            {order.order_code}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                            {formatRupiah(order.estimated_total)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-[#1D1D1F] dark:text-white">
                          {order.client_name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
                          {order.moment_category} ·{" "}
                          {order.service_type === "instastory"
                            ? `${order.quantity} Story`
                            : `${order.quantity} Slide`}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <select
                            aria-label={`Ubah tahap ${order.order_code}`}
                            disabled={busyId === order.id}
                            value={order.status}
                            onChange={(e) =>
                              patchOrder(order, {
                                status: e.target.value as OrderStatus,
                              })
                            }
                            className="rounded-lg border border-black/10 bg-[#F5F5F7] px-2 py-1 text-[11px] font-medium text-[#1D1D1F] outline-none dark:border-white/10 dark:bg-[#1C1C1E] dark:text-white"
                          >
                            {STAGES.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(order)}
                              className="rounded-lg border border-black/10 px-2 py-1 text-[10.5px] font-semibold text-[#1D1D1F] dark:border-white/15 dark:text-zinc-200"
                            >
                              Invoice
                            </button>
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                isPaid ? "bg-emerald-500" : "bg-rose-500"
                              )}
                              title={isPaid ? "Lunas" : "Belum Bayar"}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABEL VIEW (Desktop Table + Mobile Cards matching Screenshot 2) */
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((order) => {
              const isPaid =
                order.payment_status === "lunas" || order.status === "selesai";
              const isBusy = busyId === order.id;
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/10 dark:bg-[#222224]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10.5px] font-bold text-[#86868B]">
                        {order.order_code}
                      </span>
                      <p className="mt-0.5 truncate text-sm font-bold text-[#1D1D1F] dark:text-white">
                        {order.client_name}
                      </p>
                      <p className="truncate text-xs text-[#6E6E73] dark:text-zinc-400">
                        {order.moment_category} ·{" "}
                        {order.service_type === "instastory"
                          ? `${order.quantity} Story`
                          : `${order.quantity} Slide`}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                        {formatRupiah(order.estimated_total)}
                      </p>
                      <p className="text-[10.5px] text-[#86868B]">
                        {formatDateId(order.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                    <select
                      aria-label={`Status ${order.order_code}`}
                      disabled={isBusy}
                      value={order.status}
                      onChange={(e) =>
                        patchOrder(order, {
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="rounded-lg border border-black/10 bg-[#F5F5F7] px-2.5 py-1.5 text-xs font-semibold text-[#1D1D1F] outline-none dark:border-white/10 dark:bg-[#1C1C1E] dark:text-white"
                    >
                      {STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          patchOrder(order, {
                            payment_status: isPaid ? "belum_bayar" : "lunas",
                          })
                        }
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          isPaid
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/12 text-rose-600 dark:text-rose-300"
                        )}
                      >
                        {isPaid ? "Lunas" : "Belum Bayar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(order)}
                        className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1 text-[11px] font-semibold text-[#1D1D1F] dark:border-white/15 dark:text-zinc-200"
                      >
                        <FileText className="h-3 w-3" />
                        Invoice
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (lg+) */}
          <div className="hidden overflow-hidden rounded-2xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-[#222224] lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/[0.06] bg-[#F5F5F7] text-[10.5px] font-semibold uppercase tracking-wider text-[#6E6E73] dark:border-white/10 dark:bg-[#1C1C1E] dark:text-zinc-400">
                    <th className="px-4 py-3">Proyek &amp; Klien</th>
                    <th className="px-3 py-3">Tema &amp; Layanan</th>
                    <th className="px-3 py-3">Status Produksi</th>
                    <th className="px-3 py-3">Tanggal</th>
                    <th className="px-3 py-3 text-right">Nilai &amp; Status Bayar</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {filtered.map((order) => {
                    const isPaid =
                      order.payment_status === "lunas" ||
                      order.status === "selesai";
                    const isBusy = busyId === order.id;
                    const detailText = Object.values(order.moment_details || {})
                      .filter(Boolean)
                      .slice(0, 1)
                      .join("");
                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10.5px] font-bold text-[#86868B]">
                              {order.order_code}
                            </span>
                            {order.use_fast_track && (
                              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-600 dark:text-amber-300">
                                Fast Track
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-semibold text-[#1D1D1F] dark:text-white">
                            {order.client_name}
                          </p>
                          {detailText && (
                            <p className="max-w-[220px] truncate text-[11px] text-[#86868B]">
                              {detailText}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-medium text-[#1D1D1F] dark:text-zinc-200">
                            {order.moment_category}
                          </p>
                          <p className="text-[11px] text-[#86868B]">
                            {order.service_type === "instastory"
                              ? `Instastory · ${order.quantity} Story`
                              : `Feed Carousel · ${order.quantity} Slide`}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <select
                            aria-label={`Status produksi ${order.order_code}`}
                            disabled={isBusy}
                            value={order.status}
                            onChange={(e) =>
                              patchOrder(order, {
                                status: e.target.value as OrderStatus,
                              })
                            }
                            className="cursor-pointer rounded-xl border border-black/10 bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] outline-none dark:border-white/10 dark:bg-[#1C1C1E] dark:text-white"
                          >
                            {STAGES.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3.5 text-[#6E6E73] dark:text-zinc-400">
                          {formatDateId(order.created_at)}
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          <p className="font-bold tabular-nums text-[#1D1D1F] dark:text-white">
                            {formatRupiah(order.estimated_total)}
                          </p>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              patchOrder(order, {
                                payment_status: isPaid ? "belum_bayar" : "lunas",
                              })
                            }
                            className={cn(
                              "mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                              isPaid
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/12 text-rose-600 dark:text-rose-300"
                            )}
                          >
                            {isBusy ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-2.5 w-2.5" />
                            )}
                            {isPaid ? "Lunas" : "Belum Bayar"}
                          </button>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {order.drive_link && (
                              <a
                                href={order.drive_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka Drive"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#6E6E73] hover:text-[#1D1D1F] dark:border-white/10 dark:text-zinc-300 dark:hover:text-white"
                              >
                                <FolderOpen className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {order.client_whatsapp && (
                              <a
                                href={buildWhatsAppUrl(
                                  order.client_whatsapp,
                                  `Halo Kak ${order.client_name}, update proyek ${order.order_code}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Chat WA"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-emerald-600 hover:bg-emerald-500/10 dark:border-white/10 dark:text-emerald-400"
                              >
                                <Phone className="h-3.5 w-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(order)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#1D1D1F] hover:bg-black/[0.04] dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/10"
                            >
                              <FileText className="h-3 w-3" />
                              Invoice
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(order)}
                              title="Hapus"
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#86868B] hover:bg-rose-500/10 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
