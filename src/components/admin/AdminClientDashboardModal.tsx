"use client";

import React from "react";
import Link from "next/link";
import {
  X,
  Trophy,
  ShoppingBag,
  Ticket,
  History,
  Layers,
  ExternalLink,
  Mail,
  Instagram,
  Phone,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import {
  ClientOrder,
  getCategoryEmoji,
  MemberPublic,
  MemberShowcasePost,
  ORDER_STATUS_OPTIONS,
  PointTransaction,
} from "@/types/database";
import { getMemberTier } from "@/lib/loyalty";
import { cn, formatRupiah } from "@/lib/utils";

interface AdminClientDashboardModalProps {
  member: MemberPublic | null;
  rank: number;
  totalMembers: number;
  orders: ClientOrder[];
  showcases: MemberShowcasePost[];
  transactions: PointTransaction[];
  onClose: () => void;
}

function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getRankMedal(rank: number): string {
  if (rank === 1) return "🥇 #1";
  if (rank === 2) return "🥈 #2";
  if (rank === 3) return "🥉 #3";
  return `#${rank}`;
}

export function AdminClientDashboardModal({
  member,
  rank,
  totalMembers,
  orders,
  showcases,
  transactions,
  onClose,
}: AdminClientDashboardModalProps) {
  if (!member) return null;

  const tier = getMemberTier(member.lifetime_points || 0);
  const activeOrders = orders.filter((o) => o.status !== "dibatalkan");
  const completedOrders = orders.filter((o) => o.status === "selesai");
  const totalSpend = activeOrders.reduce(
    (sum, o) => sum + (o.estimated_total || 0),
    0
  );
  const activeVouchers = (member.vouchers || []).filter(
    (v) => v.status === "active"
  );
  const usedVouchers = (member.vouchers || []).filter(
    (v) => v.status === "used"
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="liquid-glass-modal relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[34px] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition-colors hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/10 dark:text-slate-300 dark:hover:text-white"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Identity Banner (Client Dashboard Preview for Admin) */}
        <div className="liquid-glass-highlight relative overflow-hidden rounded-[28px] p-5 text-white sm:p-6">
          <div className="relative flex flex-wrap items-start justify-between gap-4 pr-8">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              {member.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={member.avatar_url}
                  alt={member.full_name}
                  className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/40 sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 text-xl font-black text-white ring-2 ring-white/35 sm:h-20 sm:w-20">
                  {member.full_name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-300/35">
                    <Trophy className="h-3 w-3" />
                    Peringkat {getRankMedal(rank)} / {totalMembers}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                    {tier.emoji} {tier.name}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                    {member.member_code}
                  </span>
                  {member.auth_provider === "google" && (
                    <span className="rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-bold text-sky-100">
                      Google
                    </span>
                  )}
                </div>

                <h2 className="mt-2 truncate text-2xl font-extrabold tracking-tight">
                  {member.full_name}
                </h2>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-sky-300" />
                    {member.email}
                  </span>
                  {member.instagram_username && (
                    <span className="inline-flex items-center gap-1">
                      <Instagram className="h-3.5 w-3.5 text-pink-300" />
                      {member.instagram_username}
                    </span>
                  )}
                  {member.whatsapp_number && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-emerald-300" />
                      {member.whatsapp_number}
                    </span>
                  )}
                </div>

                {member.bio && (
                  <p className="mt-2 text-xs italic leading-relaxed text-white/90">
                    &ldquo;{member.bio}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 4 Mini KPI Tiles */}
          <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                Saldo Poin
              </p>
              <p className="mt-0.5 text-xl font-black">
                {member.points_balance}{" "}
                <span className="text-xs font-semibold text-sky-200">
                  / {member.lifetime_points} total
                </span>
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Total Order
              </p>
              <p className="mt-0.5 text-xl font-black">
                {activeOrders.length}x{" "}
                <span className="text-xs font-semibold text-emerald-300">
                  ({completedOrders.length} selesai)
                </span>
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Total Transaksi
              </p>
              <p className="mt-0.5 truncate text-lg font-black">
                {formatRupiah(totalSpend)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                Karya Member Area
              </p>
              <p className="mt-0.5 text-xl font-black">
                {showcases.length}{" "}
                <span className="text-xs font-semibold text-white/75">
                  karya
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Client Uploaded Showcases in Member Area */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-500" />
              <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                Karya yang Diupload di Member Area ({showcases.length})
              </h3>
            </div>
            <Link
              href="/member-area"
              target="_blank"
              className="text-xs font-bold text-sky-600 hover:underline dark:text-sky-300"
            >
              Buka Member Area →
            </Link>
          </div>
          {showcases.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-dashed border-black/10 py-4 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
              Klien ini belum mengupload hasil desain di Member Area.
            </p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {showcases.map((p) => (
                <Link
                  key={p.id}
                  href="/member-area"
                  target="_blank"
                  className="flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white/70 p-2.5 transition-all hover:bg-white dark:border-white/10 dark:bg-[#0E1629]/80 dark:hover:bg-[#131F3A]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.cover_image}
                    alt={p.title}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#1D1D1F] dark:text-white">
                      {p.title}
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-slate-400">
                      {getCategoryEmoji(p.category)} {p.category} ·{" "}
                      {p.slide_count} slide · ❤️ {p.likes_count || 0}
                    </p>
                    {p.order_code && (
                      <p className="font-mono text-[10px] text-sky-600 dark:text-sky-300">
                        Order: {p.order_code}
                      </p>
                    )}
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#86868B]" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Vouchers */}
        <div className="mt-6">
          <div className="flex items-center gap-2">
            <Ticket className="h-4 w-4 text-sky-500" />
            <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
              Voucher Hadiah ({activeVouchers.length} Aktif ·{" "}
              {usedVouchers.length} Terpakai)
            </h3>
          </div>
          {activeVouchers.length === 0 && usedVouchers.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-dashed border-black/10 py-4 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
              Belum ada voucher yang ditukarkan.
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeVouchers.map((v) => (
                <div
                  key={v.code}
                  className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs"
                >
                  <p className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    🎟️ {v.code} (Aktif)
                  </p>
                  <p className="text-[11px] text-[#424245] dark:text-slate-200">
                    {v.title}
                  </p>
                </div>
              ))}
              {usedVouchers.map((v) => (
                <div
                  key={v.code}
                  className="rounded-2xl border border-black/10 bg-black/[0.04] px-3 py-2 text-xs opacity-70 dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <p className="font-mono font-bold text-[#6E6E73] line-through dark:text-slate-400">
                    {v.code}
                  </p>
                  <p className="text-[11px] text-[#6E6E73] dark:text-slate-400">
                    Dipakai {v.used_order_code || ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Orders + Points Ledger side-by-side */}
        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-sky-500" />
              <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                Riwayat Order Klien ({orders.length})
              </h3>
            </div>
            {orders.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-black/10 py-6 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
                Belum ada order.
              </p>
            ) : (
              <div className="mt-2.5 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {orders.map((ord) => {
                  const st =
                    ORDER_STATUS_OPTIONS.find((o) => o.value === ord.status) ||
                    ORDER_STATUS_OPTIONS[0];
                  const detail = Object.values(ord.moment_details || {})
                    .slice(0, 2)
                    .join(" · ");
                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-black/[0.06] bg-white/70 p-3 dark:border-white/10 dark:bg-[#0E1629]/75"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1D1D1F] dark:text-sky-200">
                          {ord.order_code}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            st.badgeClass
                          )}
                        >
                          {st.shortLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#1D1D1F] dark:text-white">
                        {getCategoryEmoji(ord.moment_category)}{" "}
                        {ord.moment_category}
                        {detail ? ` — ${detail}` : ""}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E6E73] dark:text-slate-400">
                        <span>
                          {ord.service_type === "instastory"
                            ? `${ord.quantity} Story`
                            : `${ord.quantity} Slide`}{" "}
                          · {formatRupiah(ord.estimated_total)}
                        </span>
                        {(ord.points_earned || 0) > 0 && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-bold",
                              ord.points_awarded
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-300"
                            )}
                          >
                            {ord.points_awarded ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            +{ord.points_earned} Poin
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white">
                Riwayat Poin ({transactions.length})
              </h3>
            </div>
            {transactions.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-black/10 py-6 text-center text-xs text-[#6E6E73] dark:border-white/10 dark:text-slate-400">
                Belum ada riwayat poin.
              </p>
            ) : (
              <div className="mt-2.5 max-h-72 space-y-2 overflow-y-auto pr-1">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-2 rounded-2xl bg-white/70 p-2.5 dark:bg-[#0E1629]/75"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold leading-snug text-[#1D1D1F] dark:text-slate-100">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#86868B] dark:text-slate-400">
                        {formatDateTimeId(tx.created_at)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black",
                        tx.points > 0
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                      )}
                    >
                      {tx.points > 0 ? `+${tx.points}` : tx.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-black/[0.06] pt-4 text-xs dark:border-white/10">
          <span className="inline-flex items-center gap-1.5 text-[#6E6E73] dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-sky-500" />
            Inspeksi Dashboard Klien · ALAMDA CREACTIVE STUDIO
          </span>
          <button
            type="button"
            onClick={onClose}
            className="liquid-glass-btn-primary rounded-full px-5 py-2 text-xs font-bold text-white"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
