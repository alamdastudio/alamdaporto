"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  FileText,
  CheckCircle2,
  Plus,
  Loader2,
  Copy,
  Check,
  Send,
  Eye,
  Wallet,
} from "lucide-react";
import { ClientOrder } from "@/types/database";
import { buildWhatsAppUrl, cn, formatRupiah } from "@/lib/utils";

interface AdminInvoiceDatabaseProps {
  orders: ClientOrder[];
  onOrderUpdated: (updated: ClientOrder) => void;
  onOpenInvoice: (order: ClientOrder) => void;
  onOpenNewOrder: () => void;
  onNavigateFinance?: () => void;
}

const STUDIO_BANK = "Bank Jago: 505976989691 (a.n. Firdausi)";
const STUDIO_ACCOUNT_ONLY = "505976989691";

export function AdminInvoiceDatabase({
  orders,
  onOrderUpdated,
  onOpenInvoice,
  onOpenNewOrder,
  onNavigateFinance,
}: AdminInvoiceDatabaseProps) {
  const [query, setQuery] = useState("");
  const [payFilter, setPayFilter] = useState<"all" | "unpaid" | "paid">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedBank, setCopiedBank] = useState(false);

  const billableOrders = useMemo(
    () =>
      [...orders]
        .filter((o) => o.status !== "dibatalkan")
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ),
    [orders]
  );

  const totals = useMemo(() => {
    let unpaid = 0;
    let unpaidCount = 0;
    let paid = 0;
    let paidCount = 0;
    let inProgress = 0;
    let inProgressCount = 0;

    for (const o of billableOrders) {
      const amt = Number(o.estimated_total) || 0;
      const isPaid = o.payment_status === "lunas" || o.status === "selesai";
      if (isPaid) {
        paid += amt;
        paidCount += 1;
      } else {
        unpaid += amt;
        unpaidCount += 1;
      }
      if (o.status === "baru" || o.status === "diproses" || o.status === "revisi") {
        inProgress += amt;
        inProgressCount += 1;
      }
    }
    return {
      unpaid,
      unpaidCount,
      paid,
      paidCount,
      inProgress,
      inProgressCount,
    };
  }, [billableOrders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return billableOrders.filter((o) => {
      const isPaid = o.payment_status === "lunas" || o.status === "selesai";
      if (payFilter === "paid" && !isPaid) return false;
      if (payFilter === "unpaid" && isPaid) return false;
      if (!q) return true;
      return (
        o.client_name.toLowerCase().includes(q) ||
        o.order_code.toLowerCase().includes(q) ||
        (o.invoice_number || "").toLowerCase().includes(q) ||
        (o.moment_category || "").toLowerCase().includes(q)
      );
    });
  }, [billableOrders, query, payFilter]);

  const togglePaid = async (order: ClientOrder) => {
    const isPaid = order.payment_status === "lunas" || order.status === "selesai";
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_status: isPaid ? "belum_bayar" : "lunas",
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as ClientOrder;
        onOrderUpdated(updated);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_ACCOUNT_ONLY);
      setCopiedBank(true);
      window.setTimeout(() => setCopiedBank(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-bold tracking-[-0.03em] text-[#1D1D1F] dark:text-white sm:text-3xl">
          Invoice
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateFinance && (
            <button
              type="button"
              onClick={onNavigateFinance}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] dark:border-white/10 dark:bg-[#222224] dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <Wallet className="h-3.5 w-3.5" />
              Keuangan
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewOrder}
            className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Invoice Manual
          </button>
        </div>
      </div>

      {/* 3 Top Summary Cards (matching Screenshot 3) */}
      <div className="grid gap-3.5 md:grid-cols-3">
        <div className="rounded-2xl border border-black/[0.07] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#6E6E73] dark:text-zinc-400">
              Belum Dibayar
            </span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {totals.unpaidCount} invoice
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRupiah(totals.unpaid)}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-[11px] dark:border-white/[0.08]">
            <span className="truncate text-[#86868B]">{STUDIO_BANK}</span>
            <button
              type="button"
              onClick={handleCopyAccount}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold hover:underline"
              style={{ color: "var(--accent-color)" }}
            >
              {copiedBank ? (
                <>
                  <Check className="h-3 w-3" />
                  Disalin
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Salin Rek
                </>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.07] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:p-5">
          <span className="text-xs font-medium text-[#6E6E73] dark:text-zinc-400">
            Sudah Lunas
          </span>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatRupiah(totals.paid)}
          </p>
          <p className="mt-3 text-[11px] text-[#86868B]">
            {totals.paidCount} invoice selesai dibayar
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.07] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:p-5">
          <span className="text-xs font-medium text-[#6E6E73] dark:text-zinc-400">
            Sedang Dikerjakan
          </span>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#1D1D1F] dark:text-white">
            {formatRupiah(totals.inProgress)}
          </p>
          <p className="mt-3 text-[11px] text-[#86868B]">
            {totals.inProgressCount} proyek aktif
          </p>
        </div>
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-black/[0.08] bg-white p-1 dark:border-white/10 dark:bg-[#222224]">
          {[
            { id: "all" as const, label: `Semua (${billableOrders.length})` },
            {
              id: "unpaid" as const,
              label: `Belum Bayar (${totals.unpaidCount})`,
            },
            { id: "paid" as const, label: `Lunas (${totals.paidCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPayFilter(f.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                payFilter === f.id
                  ? "bg-[#1D1D1F] text-white dark:bg-white dark:text-[#1D1D1F]"
                  : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari klien atau proyek..."
            className="w-full rounded-xl border border-black/10 bg-white py-2 pl-10 pr-4 text-xs text-[#1D1D1F] outline-none focus:border-black/25 dark:border-white/10 dark:bg-[#222224] dark:text-white"
          />
        </div>
      </div>

      {/* Invoice Cards (matching Ruma Diary Invoice List) */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-[#222224]">
          <FileText className="mx-auto h-8 w-8 text-[#86868B]" />
          <p className="mt-2 text-sm font-semibold text-[#1D1D1F] dark:text-white">
            Belum ada invoice
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((o) => {
            const isPaid =
              o.payment_status === "lunas" || o.status === "selesai";
            const isBusy = busyId === o.id;
            const invNo = o.invoice_number || `INV-${o.order_code}`;
            const waBillingUrl = buildWhatsAppUrl(
              o.client_whatsapp || "",
              `Halo Kak ${o.client_name}, berikut rincian tagihan ${invNo} untuk ${o.moment_category} (${o.quantity} ${
                o.service_type === "instastory" ? "Story" : "Slide"
              }) sebesar ${formatRupiah(o.estimated_total)}. Pembayaran dapat melalui ${STUDIO_BANK}. Terima kasih.`
            );

            return (
              <div
                key={o.id}
                className="rounded-2xl border border-black/[0.07] bg-white p-4 dark:border-white/10 dark:bg-[#222224] sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1D1D1F] dark:text-white">
                      {o.client_name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[#6E6E73] dark:text-zinc-400">
                        {invNo}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-semibold",
                          isPaid
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        )}
                      >
                        {isPaid ? "Lunas" : "Belum Bayar"}
                      </span>
                    </div>
                  </div>

                  <p className="text-lg font-bold tabular-nums text-[#1D1D1F] dark:text-white sm:text-xl">
                    {formatRupiah(o.estimated_total)}
                  </p>
                </div>

                {/* Itemized Line */}
                <div className="mt-3.5 rounded-xl border border-black/[0.05] bg-[#FBFBFD] px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-[#1C1C1E]">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1D1D1F] dark:text-zinc-100">
                        {o.moment_category} ·{" "}
                        {o.service_type === "instastory"
                          ? `Instastory (${o.quantity} Story)`
                          : `Feed Carousel (${o.quantity} Slide)`}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#86868B]">
                        {o.order_code}
                        {o.design_concept ? ` · ${o.design_concept}` : ""}
                        {o.include_addon ? " · + Add-On Grading" : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-[#1D1D1F] dark:text-zinc-200">
                      {formatRupiah(o.estimated_total)}
                    </span>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(o)}
                      className="liquid-glass-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Unduh PDF
                    </button>
                    {o.client_whatsapp && (
                      <a
                        href={waBillingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-black/10 dark:border-white/10 dark:bg-[#1C1C1E] dark:text-zinc-200 dark:hover:bg-white/10"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Pesan
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(o)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-black/[0.04] dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/10"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Pratinjau
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => togglePaid(o)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors",
                      isPaid
                        ? "border border-black/10 text-[#6E6E73] hover:text-[#1D1D1F] dark:border-white/15 dark:text-zinc-300"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    )}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {isPaid ? "Tandai Belum Bayar" : "Tandai Lunas"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
