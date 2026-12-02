"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  ArrowLeft,
  Info,
  Loader2,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { ThemeModeToggle } from "@/components/providers/SiteThemeProvider";
import { SpatialCard3D } from "@/components/ui/SpatialCard3D";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function AdminLoginClient({
  nextPath = "/admin",
  initialGateUnlocked = false,
  prefilledCode = "",
}: {
  nextPath?: string;
  initialGateUnlocked?: boolean;
  prefilledCode?: string;
}) {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();

  const [gateUnlocked, setGateUnlocked] = useState(initialGateUnlocked);
  const [accessCode, setAccessCode] = useState(prefilledCode);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [gateError, setGateError] = useState("");

  const [email, setEmail] = useState(supabaseReady ? "" : "admin@daofeed.id");
  const [password, setPassword] = useState(supabaseReady ? "" : "daofeed123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerifyGate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError("");
    setVerifyingCode(true);

    try {
      const res = await fetch("/api/admin/access-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: accessCode.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGateError(data.error || "Kode akses khusus tidak valid.");
        setVerifyingCode(false);
        return;
      }
      setGateUnlocked(true);
    } catch {
      setGateError("Terjadi kesalahan koneksi saat memverifikasi kode.");
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          accessCode: accessCode.trim() || undefined,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Email atau password salah.");
        setLoading(false);
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi saat login.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-transparent px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition-all hover:scale-[1.02] dark:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Website
          </Link>
          <ThemeModeToggle compact />
        </div>

        <SpatialCard3D
          intensity="subtle"
          className="liquid-glass-card rounded-[28px] p-7 sm:p-9"
        >
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/daofeed-avatar.webp"
              alt="Logo ALAMDA CREACTIVE STUDIO"
              className="mx-auto h-16 w-16 rounded-2xl object-cover shadow-md ring-1 ring-black/10 dark:ring-white/20"
            />
            <p className="mt-3 text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#6E6E73] dark:text-zinc-400">
              ALAMDA CREACTIVE STUDIO
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              {gateUnlocked ? "Administrator Login" : "Akses Terbatas Studio"}
            </h1>
            <p className="mt-1.5 text-xs text-[#6E6E73] dark:text-slate-400 sm:text-sm">
              {gateUnlocked
                ? "Masuk untuk mengelola portofolio, pesanan, dan data member."
                : "Halaman ini dilindungi. Masukkan kode akses khusus untuk melanjutkan."}
            </p>
          </div>

          {!gateUnlocked ? (
            /* STEP 1: SECRET ACCESS CODE GATE */
            <form onSubmit={handleVerifyGate} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="secret-access-code"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-slate-400"
                >
                  Kode Akses Khusus
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                  <input
                    id="secret-access-code"
                    type="password"
                    required
                    autoFocus
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Masukkan kode akses studio"
                    className="w-full rounded-2xl border border-black/10 bg-white/90 py-3.5 pl-11 pr-4 text-sm tracking-widest text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                  />
                </div>
              </div>

              {gateError && (
                <p className="rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  {gateError}
                </p>
              )}

              <button
                type="submit"
                disabled={verifyingCode}
                className="liquid-glass-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
              >
                {verifyingCode ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memverifikasi Kode...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Buka Gerbang Administrator
                  </>
                )}
              </button>
            </form>
          ) : (
            /* STEP 2: ADMINISTRATOR EMAIL & PASSWORD LOGIN */
            <>
              {!supabaseReady && (
                <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-950 dark:text-emerald-200">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="font-bold">Mode Studio Lokal Aktif</p>
                      <p className="mt-0.5">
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
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-slate-400"
                  >
                    Email Administrator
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
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-3.5 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-slate-400"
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
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-3.5 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="liquid-glass-btn-primary mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memverifikasi...
                    </>
                  ) : (
                    "Masuk ke Dashboard Administrator"
                  )}
                </button>
              </form>
            </>
          )}
        </SpatialCard3D>
      </div>
    </div>
  );
}
