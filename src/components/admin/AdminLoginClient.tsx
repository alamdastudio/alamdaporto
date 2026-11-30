"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, ArrowLeft, Info, Loader2 } from "lucide-react";
import { ThemeModeToggle } from "@/components/providers/SiteThemeProvider";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function AdminLoginClient() {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();

  const [email, setEmail] = useState(supabaseReady ? "" : "admin@daofeed.id");
  const [password, setPassword] = useState(supabaseReady ? "" : "daofeed123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Email atau password salah.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi saat login.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FBFBFD] px-4 py-12 dark:bg-[#09090B]">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Website
          </Link>
          <ThemeModeToggle compact />
        </div>

        <div className="rounded-[32px] border border-black/[0.08] bg-white p-7 shadow-apple-lg dark:border-white/10 dark:bg-[#141417] sm:p-9">
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/daofeed-avatar.webp"
              alt="DaoFeed Official Logo"
              className="mx-auto h-16 w-16 rounded-2xl object-cover shadow-md ring-1 ring-black/10 dark:ring-white/15"
            />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              DaoFeed Admin Studio
            </h1>
            <p className="mt-1.5 text-sm text-[#6E6E73] dark:text-zinc-400">
              Masuk untuk upload portfolio baru langsung dari web (seperti
              posting IG / TikTok).
            </p>
          </div>

          {!supabaseReady && (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-bold">
                    Mode Studio Lokal Aktif (Langsung Bisa Upload!)
                  </p>
                  <p className="mt-0.5">
                    Foto &amp; portfolio yang kamu upload langsung tersimpan
                    permanen di server lokal (dan otomatis pindah ke Supabase
                    kapan pun <code>.env.local</code> diisi).
                    <br />
                    Email: <strong>admin@daofeed.id</strong> · Password:{" "}
                    <strong>daofeed123</strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-zinc-400"
              >
                Email Admin
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@daofeed.id"
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] py-3.5 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:bg-white focus:ring-4 focus:ring-black/[0.05] dark:border-white/10 dark:bg-[#1C1C20] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#6E6E73] dark:text-zinc-400"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-black/10 bg-[#FBFBFD] py-3.5 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none transition-all focus:border-black/30 focus:bg-white focus:ring-4 focus:ring-black/[0.05] dark:border-white/10 dark:bg-[#1C1C20] dark:text-white"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white shadow-apple transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              style={{ backgroundColor: "var(--accent-color)" }}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memverifikasi...
                </>
              ) : (
                "Masuk ke Dashboard Admin"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
