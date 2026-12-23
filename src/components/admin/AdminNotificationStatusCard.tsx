"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Mail,
  MessageCircle,
  Send,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NotificationChannels {
  gmail: {
    configured: boolean;
    recipient: string;
  };
  whatsapp: {
    configured: boolean;
    provider: "fonnte" | "callmebot" | "webhook" | "none";
    target: string;
  };
}

export function AdminNotificationStatusCard() {
  const [channels, setChannels] = useState<NotificationChannels | null>(null);
  const [browserPerm, setBrowserPerm] = useState<string>("default");
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState("");

  const loadChannels = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/test-notification", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { channels: NotificationChannels };
        setChannels(data.channels);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    void loadChannels();
    if (typeof window !== "undefined" && "Notification" in window) {
      setBrowserPerm(Notification.permission);
    }
  }, [loadChannels]);

  const handleEnableBrowserNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
  };

  const handleTestNotification = async () => {
    setTesting(true);
    setTestMessage("");
    try {
      const res = await fetch("/api/admin/test-notification", {
        method: "POST",
      });
      const data = (await res.json()) as {
        channels: NotificationChannels;
        result: {
          gmail: { sent: boolean; skipped?: boolean; error?: string };
          whatsapp: {
            sent: boolean;
            skipped?: boolean;
            provider?: string;
            error?: string;
          };
        };
      };
      if (data.channels) setChannels(data.channels);

      const parts: string[] = [];
      if (data.result?.gmail?.sent) {
        parts.push("Email Gmail terkirim");
      } else if (data.result?.gmail?.error) {
        parts.push(`Gmail gagal: ${data.result.gmail.error}`);
      } else {
        parts.push("Gmail belum diisi env (GMAIL_USER & GMAIL_APP_PASSWORD)");
      }

      if (data.result?.whatsapp?.sent) {
        parts.push(`WA Admin terkirim (${data.result.whatsapp.provider})`);
      } else if (data.result?.whatsapp?.error) {
        parts.push(`WA gagal: ${data.result.whatsapp.error}`);
      } else {
        parts.push(
          "WA otomatis belum diisi env (FONNTE_TOKEN / CALLMEBOT_API_KEY)"
        );
      }

      setTestMessage(parts.join(" · "));
    } catch {
      setTestMessage("Gagal menjalankan tes notifikasi.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rounded-[24px] border border-black/[0.07] bg-white p-5 shadow-apple-card dark:border-white/[0.08] dark:bg-[#222224] lg:col-span-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1D1D1F] dark:text-white">
              Notifikasi Order Baru (Admin, Gmail &amp; WhatsApp)
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-zinc-400">
              Setiap order masuk akan langsung muncul di panel Admin, dikirim ke
              Gmail, dan diteruskan ke WA Admin.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {browserPerm !== "granted" && (
            <button
              type="button"
              onClick={() => void handleEnableBrowserNotif()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] transition-colors hover:bg-black/[0.06] dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <Bell className="h-3.5 w-3.5" />
              Aktifkan Notif Browser
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleTestNotification()}
            disabled={testing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-[#1D1D1F]"
          >
            <Send className="h-3.5 w-3.5" />
            {testing ? "Mengirim..." : "Tes Kirim Notifikasi"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {/* Panel Admin */}
        <div className="rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-3.5 dark:border-white/[0.07] dark:bg-[#1A1A1D]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
              <Bell className="h-3.5 w-3.5 text-emerald-500" />
              Panel Admin
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Aktif
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#6E6E73] dark:text-zinc-400">
            Badge &amp; pop-up order baru aktif. Notif browser:{" "}
            <strong>
              {browserPerm === "granted"
                ? "Diizinkan"
                : browserPerm === "denied"
                ? "Diblokir"
                : "Belum diaktifkan"}
            </strong>
            .
          </p>
        </div>

        {/* Gmail */}
        <div className="rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-3.5 dark:border-white/[0.07] dark:bg-[#1A1A1D]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
              <Mail className="h-3.5 w-3.5 text-sky-500" />
              Gmail Admin
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                channels?.gmail.configured
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              )}
            >
              {channels?.gmail.configured ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Terhubung
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  Perlu Env
                </>
              )}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
            {channels?.gmail.configured
              ? `Tujuan: ${channels.gmail.recipient}`
              : "Set GMAIL_USER & GMAIL_APP_PASSWORD di Vercel."}
          </p>
        </div>

        {/* WhatsApp Admin */}
        <div className="rounded-2xl border border-black/[0.06] bg-[#FBFBFD] p-3.5 dark:border-white/[0.07] dark:bg-[#1A1A1D]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
              WA Admin
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                channels?.whatsapp.configured
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              )}
            >
              {channels?.whatsapp.configured ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  {channels.whatsapp.provider}
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3 w-3" />
                  Perlu Env
                </>
              )}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] text-[#6E6E73] dark:text-zinc-400">
            {channels?.whatsapp.configured
              ? `Tujuan: +${channels.whatsapp.target}`
              : "Set FONNTE_TOKEN atau CALLMEBOT_API_KEY di Vercel."}
          </p>
        </div>
      </div>

      {testMessage && (
        <p className="mt-3 rounded-xl bg-black/[0.04] px-3 py-2 text-xs font-medium text-[#1D1D1F] dark:bg-white/[0.06] dark:text-zinc-200">
          {testMessage}
        </p>
      )}
    </div>
  );
}
