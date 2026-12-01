"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  FileText,
  Layers,
  Loader2,
  Plus,
  Smartphone,
  Zap,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  ExternalLink,
} from "lucide-react";
import { ClientOrder, OrderStatus } from "@/types/database";
import { cn, formatDateId, formatRupiah, normalizeExternalUrl } from "@/lib/utils";

interface AdminProductionTimelineProps {
  orders: ClientOrder[];
  onOrderUpdated: (updated: ClientOrder) => void;
  onOpenInvoice: (order: ClientOrder) => void;
  onOpenAddOrder?: () => void;
}

const TIMELINE_STAGES: { value: OrderStatus; label: string; short: string }[] =
  [
    { value: "baru", label: "Antrean Masuk", short: "Baru" },
    { value: "diproses", label: "Pengerjaan", short: "Proses" },
    { value: "revisi", label: "Revisi", short: "Revisi" },
    { value: "acc_menunggu_bayar", label: "ACC / Bayar", short: "ACC" },
    { value: "selesai", label: "Selesai", short: "Selesai" },
  ];

type TimelineFilter = "active" | "fast_track" | "completed" | "all";

function getStageIndex(status: OrderStatus): number {
  const idx = TIMELINE_STAGES.findIndex((s) => s.value === status);
  return idx >= 0 ? idx : 0;
}

function getDeadlineBadge(dueDate?: string | null, status?: OrderStatus) {
  if (!dueDate || status === "selesai" || status === "dibatalkan") return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) {
    return {
      label: `Terlambat ${Math.abs(diffDays)} hari`,
      className:
        "bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300",
      urgent: true,
    };
  }
  if (diffDays === 0) {
    return {
      label: "Target Hari Ini",
      className:
        "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
      urgent: true,
    };
  }
  if (diffDays === 1) {
    return {
      label: "Target Besok (H-1)",
      className:
        "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
      urgent: false,
    };
  }
  return {
    label: `H-${diffDays} · ${formatDateId(dueDate)}`,
    className:
      "bg-black/[0.06] text-[#424245] dark:bg-white/10 dark:text-zinc-300",
    urgent: false,
  };
}

export function AdminProductionTimeline({
  orders,
  onOrderUpdated,
  onOpenInvoice,
  onOpenAddOrder,
}: AdminProductionTimelineProps) {
  const [filter, setFilter] = useState<TimelineFilter>("active");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const nonCancelled = useMemo(
    () => orders.filter((o) => o.status !== "dibatalkan"),
    [orders]
  );

  const counts = useMemo(() => {
    return {
      baru: nonCancelled.filter((o) => o.status === "baru").length,
      diproses: nonCancelled.filter((o) => o.status === "diproses").length,
      revisiAcc: nonCancelled.filter(
        (o) => o.status === "revisi" || o.status === "acc_menunggu_bayar"
      ).length,
      selesai: nonCancelled.filter((o) => o.status === "selesai").length,
      fastTrack: nonCancelled.filter(
        (o) => o.use_fast_track && o.status !== "selesai"
      ).length,
    };
  }, [nonCancelled]);

  const visibleOrders = useMemo(() => {
    const filtered = nonCancelled.filter((o) => {
      if (filter === "active") return o.status !== "selesai";
      if (filter === "fast_track")
        return o.use_fast_track && o.status !== "selesai";
      if (filter === "completed") return o.status === "selesai";
      return true;
    });

    // Sort active projects: Fast Track first, then earliest due_date, then newest
    return [...filtered].sort((a, b) => {
      if (a.status !== "selesai" && b.status !== "selesai") {
        if (a.use_fast_track !== b.use_fast_track) {
          return a.use_fast_track ? -1 : 1;
        }
        if (a.due_date && b.due_date) {
          return a.due_date.localeCompare(b.due_date);
        }
        if (a.due_date) return -1;
        if (b.due_date) return 1;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }, [nonCancelled, filter]);

  const handleQuickPatch = async (
    order: ClientOrder,
    patch: { status?: OrderStatus; due_date?: string | null }
  ) => {
    setUpdatingId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return;
      const updated = (await res.json()) as ClientOrder;
      onOrderUpdated(updated);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="space-y-5">
      {/* Header & Summary KPIs */}
      <div className="rounded-[30px] border border-black/[0.06] bg-white p-5 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#6E6E73] dark:text-zinc-400">
              <Clock
                className="h-3.5 w-3.5"
                style={{ color: "var(--accent-color)" }}
              />
              <span>Manajemen Produksi &amp; Penagihan</span>
            </div>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              Timeline Pengerjaan Desain &amp; Invoice
            </h3>
            <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-zinc-400">
              Pantau progres setiap proyek, atur target selesai, perbarui tahap
              langsung, dan terbitkan invoice resmi ke WhatsApp klien.
            </p>
          </div>

          {onOpenAddOrder && (
            <button
              type="button"
              onClick={onOpenAddOrder}
              className="liquid-glass-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold text-white transition-transform hover:scale-[1.02] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Pesanan</span>
            </button>
          )}
        </div>

        {/* Mini Production Pipeline Counters */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
              Antrean Masuk
            </p>
            <p className="mt-1 text-2xl font-black text-[#1D1D1F] dark:text-white">
              {counts.baru}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
              Sedang Dikerjakan
            </p>
            <p className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {counts.diproses}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
              Revisi &amp; Siap ACC
            </p>
            <p className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">
              {counts.revisiAcc}
            </p>
          </div>
          <div className="rounded-2xl border border-black/[0.05] bg-[#FBFBFD] p-3.5 dark:border-white/[0.08] dark:bg-[#1C1C1C]">
            <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-zinc-400">
              Selesai
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {counts.selesai}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: "active",
                label: `Aktif (${counts.baru + counts.diproses + counts.revisiAcc})`,
              },
              {
                id: "fast_track",
                label: `Fast Track ⚡ (${counts.fastTrack})`,
              },
              { id: "completed", label: `Selesai (${counts.selesai})` },
              { id: "all", label: `Semua (${nonCancelled.length})` },
            ] as { id: TimelineFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                filter === tab.id
                  ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1C1C1C]"
                  : "bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F] dark:bg-white/[0.07] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Project Timeline Cards */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 bg-white px-6 py-12 text-center dark:border-white/10 dark:bg-[#222224]">
          <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
            Tidak ada proyek pada filter ini.
          </p>
          <p className="mt-1 text-xs text-[#6E6E73] dark:text-zinc-400">
            Pilih filter lain atau klik Tambah Pesanan untuk mencatat proyek
            baru.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleOrders.map((order) => {
            const currentStageIdx = getStageIndex(order.status);
            const isUpdating = updatingId === order.id;
            const deadline = getDeadlineBadge(order.due_date, order.status);
            const isPaid =
              order.payment_status === "lunas" || order.status === "selesai";

            return (
              <div
                key={order.id}
                className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-sm transition-all dark:border-white/[0.08] dark:bg-[#222224]"
              >
                {/* Row 1: Client + Project Meta + Invoice Button */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#F5F5F7] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1D1D1F] dark:bg-white/10 dark:text-zinc-200">
                        {order.order_code}
                      </span>
                      {order.use_fast_track && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                          <Zap className="h-3 w-3" />
                          Fast Track
                        </span>
                      )}
                      {deadline && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            deadline.className
                          )}
                        >
                          {deadline.urgent && (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {deadline.label}
                        </span>
                      )}
                      {order.invoice_number && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            isPaid
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                          )}
                        >
                          {isPaid && <CheckCircle2 className="h-3 w-3" />}
                          {order.invoice_number} ·{" "}
                          {isPaid ? "Lunas" : "Invoice Terbit"}
                        </span>
                      )}
                    </div>

                    <h4 className="mt-2 text-base font-extrabold text-[#1D1D1F] dark:text-white">
                      {order.client_name}{" "}
                      <span className="text-xs font-medium text-[#6E6E73] dark:text-zinc-400">
                        {order.instagram_username !== "-"
                          ? order.instagram_username
                          : ""}
                      </span>
                    </h4>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E6E73] dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1D1D1F] dark:text-zinc-200">
                        {order.service_type === "instastory" ? (
                          <Smartphone className="h-3.5 w-3.5" />
                        ) : (
                          <Layers className="h-3.5 w-3.5" />
                        )}
                        {order.service_type === "instastory"
                          ? `Instastory (${order.quantity} Story)`
                          : `Feed Carousel (${order.quantity} Slide)`}
                      </span>
                      <span>· {order.moment_category}</span>
                      <span className="font-bold text-[#1D1D1F] dark:text-zinc-200">
                        · {formatRupiah(order.estimated_total)}
                      </span>
                    </div>
                  </div>

                  {/* Right Actions: Drive Link + Target Date + Invoice Button */}
                  <div className="flex flex-wrap items-center gap-2">
                    {normalizeExternalUrl(order.drive_link) && (
                      <a
                        href={normalizeExternalUrl(order.drive_link)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#FBFBFD] px-3 py-1.5 text-[11px] font-bold text-[#1D1D1F] transition-colors hover:bg-black/5 dark:border-white/12 dark:bg-[#1C1C1C] dark:text-zinc-200 dark:hover:bg-white/10"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Buka Drive</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    )}
                    <label
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#FBFBFD] px-3 py-1.5 text-[11px] font-semibold text-[#424245] dark:border-white/10 dark:bg-[#1C1C1C] dark:text-zinc-300"
                      title="Atur Target Selesai"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#86868B]" />
                      <input
                        type="date"
                        value={order.due_date || ""}
                        disabled={isUpdating}
                        onChange={(e) =>
                          handleQuickPatch(order, {
                            due_date: e.target.value || null,
                          })
                        }
                        className="bg-transparent text-[11px] font-semibold outline-none"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => onOpenInvoice(order)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 active:scale-95"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>
                        {order.invoice_number
                          ? "Lihat / Kirim Invoice"
                          : "Terbitkan Invoice"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Row 2: Interactive 5-Stage Production Progress Bar */}
                <div className="mt-4 border-t border-black/[0.05] pt-4 dark:border-white/[0.08]">
                  <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                    {TIMELINE_STAGES.map((stage, idx) => {
                      const isDone = idx < currentStageIdx;
                      const isCurrent = idx === currentStageIdx;
                      return (
                        <React.Fragment key={stage.value}>
                          <button
                            type="button"
                            disabled={isUpdating || isCurrent}
                            onClick={() =>
                              handleQuickPatch(order, { status: stage.value })
                            }
                            title={`Ubah tahap ke ${stage.label}`}
                            className={cn(
                              "group flex flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-center transition-all sm:flex-row sm:gap-1.5 sm:px-3",
                              isCurrent
                                ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-white dark:text-[#1C1C1C]"
                                : isDone
                                ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                                : "bg-[#F5F5F7] text-[#6E6E73] hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/[0.06] dark:text-zinc-400 dark:hover:bg-white/15 dark:hover:text-white"
                            )}
                          >
                            <span className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-black">
                              {isUpdating && isCurrent ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : isDone ||
                                (isCurrent && stage.value === "selesai") ? (
                                <Check className="h-3 w-3" strokeWidth={3} />
                              ) : (
                                idx + 1
                              )}
                            </span>
                            <span className="text-[10px] font-bold sm:text-[11px]">
                              {stage.short}
                            </span>
                          </button>

                          {idx < TIMELINE_STAGES.length - 1 && (
                            <div
                              className={cn(
                                "h-0.5 flex-1 rounded-full transition-colors",
                                idx < currentStageIdx
                                  ? "bg-emerald-500"
                                  : "bg-black/10 dark:bg-white/10"
                              )}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
