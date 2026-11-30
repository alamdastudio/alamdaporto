"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  UserPlus,
  Mail,
  Lock,
  Instagram,
  Music2,
  Phone,
  Loader2,
  Gift,
  Sparkles,
  X,
} from "lucide-react";
import { ThemeModeToggle } from "@/components/providers/SiteThemeProvider";
import { WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import { cn } from "@/lib/utils";

export type AuthTabMode = "member_login" | "member_register";

interface UnifiedAuthClientProps {
  initialMode?: AuthTabMode;
  nextPath?: string;
  googleOAuthReady?: boolean;
  initialError?: string;
}

function GoogleLogoSvg({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function UnifiedAuthClient({
  initialMode = "member_login",
  nextPath,
  googleOAuthReady = false,
  initialError = "",
}: UnifiedAuthClientProps) {
  const router = useRouter();

  const [mode, setMode] = useState<AuthTabMode>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  // Member Login state
  const [memberIdentifier, setMemberIdentifier] = useState("");
  const [memberPassword, setMemberPassword] = useState("");

  // Member Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regIg, setRegIg] = useState("");
  const [regTiktok, setRegTiktok] = useState("");
  const [regWa, setRegWa] = useState("");
  const [regPassword, setRegPassword] = useState("");

  // Local Mode Google Account Picker Modal (used when GOOGLE_CLIENT_ID is not yet configured)
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleName, setGoogleName] = useState("");
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleIg, setGoogleIg] = useState("");
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState("");

  const switchMode = (next: AuthTabMode) => {
    setMode(next);
    setError("");
  };

  const handleGoogleButtonClick = () => {
    setError("");
    if (googleOAuthReady) {
      window.location.href = "/api/member/auth/google";
      return;
    }
    setGoogleError("");
    setGoogleModalOpen(true);
  };

  const handleLocalGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleError("");
    setGoogleSubmitting(true);
    try {
      const res = await fetch("/api/member/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: googleName.trim(),
          email: googleEmail.trim(),
          instagram_username: googleIg.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        isNew?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setGoogleError(data.error || "Gagal masuk dengan akun Google.");
        setGoogleSubmitting(false);
        return;
      }
      setGoogleModalOpen(false);
      router.push(data.isNew ? "/member?welcome=1" : "/member");
      router.refresh();
    } catch {
      setGoogleError("Gagal terhubung ke server. Coba lagi ya.");
      setGoogleSubmitting(false);
    }
  };

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/member/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: memberIdentifier.trim(),
          password: memberPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Email / username IG atau password salah.");
        setLoading(false);
        return;
      }
      router.push(
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("/admin")
          ? nextPath
          : "/member"
      );
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Coba lagi ya.");
      setLoading(false);
    }
  };

  const handleMemberRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/member/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: regName.trim(),
          email: regEmail.trim(),
          instagram_username: regIg.trim(),
          tiktok_username: regTiktok.trim() || undefined,
          whatsapp_number: regWa.trim() || undefined,
          password: regPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mendaftar akun member.");
        setLoading(false);
        return;
      }
      router.push("/member?welcome=1");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server saat pendaftaran.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-transparent px-4 py-10 sm:py-14">
      <div className="w-full max-w-lg">
        {/* Top Row */}
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/"
            className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#1D1D1F] transition-all hover:scale-[1.02] dark:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Website
          </Link>
          <ThemeModeToggle compact />
        </div>

        {/* Main Liquid Glass Member Auth Card (Member-Only) */}
        <div className="liquid-glass-modal rounded-[34px] p-6 sm:p-8">
          <div className="text-center">
            {/* Official Studio Avatar Logo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo/daofeed-avatar.webp"
              alt="Logo ALAMDA CREACTIVE STUDIO"
              className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-md ring-1 ring-black/10 dark:ring-white/20"
            />
            <p className="mt-2.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#6E6E73] dark:text-sky-300">
              ALAMDA CREACTIVE STUDIO
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              {mode === "member_register"
                ? "Daftar Member Baru ✨"
                : "Masuk Member Club"}
            </h1>
            <p className="mt-1 text-xs text-[#6E6E73] dark:text-slate-400 sm:text-sm">
              {mode === "member_register"
                ? "Kumpulkan poin setiap kali order, bagikan karya di Member Area & tukar desain gratis!"
                : "Masuk ke akun Member untuk melihat saldo poin, peringkat, dan riwayat order."}
            </p>
          </div>

          {/* 2-Tab Member Switcher (Login / Register Only) */}
          <div className="liquid-glass-pill mt-6 grid grid-cols-2 gap-1 rounded-2xl p-1">
            {[
              {
                id: "member_login" as const,
                label: "Masuk Member",
                icon: User,
              },
              {
                id: "member_register" as const,
                label: "Daftar Member",
                icon: UserPlus,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchMode(tab.id)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all",
                    active
                      ? "bg-[#1D1D1F] text-white shadow-sm dark:bg-sky-400 dark:text-[#081020]"
                      : "text-[#6E6E73] hover:text-[#1D1D1F] dark:text-slate-300 dark:hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* MODE 1: MEMBER LOGIN */}
          {mode === "member_login" && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2.5 rounded-2xl border border-sky-500/20 bg-sky-500/[0.08] px-3.5 py-2.5 text-xs text-sky-900 dark:text-sky-200">
                <Gift className="h-4 w-4 shrink-0 text-sky-500" />
                <span>
                  Belum jadi member? Daftar cepat pakai Google atau email &amp;
                  langsung dapat{" "}
                  <strong>+{WELCOME_BONUS_POINTS} Poin Sambutan</strong>!
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleButtonClick}
                className="flex w-full items-center justify-center gap-3 rounded-full border border-black/12 bg-white px-5 py-3 text-sm font-bold text-[#1D1D1F] shadow-sm transition-all hover:bg-[#F5F5F7] active:scale-[0.98] dark:border-white/15 dark:bg-[#111C35] dark:text-white dark:hover:bg-[#162444]"
              >
                <GoogleLogoSvg className="h-5 w-5" />
                <span>Lanjutkan dengan Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-black/10 dark:border-white/10" />
                <span className="mx-3 shrink text-[11px] font-semibold text-[#86868B] dark:text-slate-400">
                  atau masuk dengan email
                </span>
                <div className="flex-grow border-t border-black/10 dark:border-white/10" />
              </div>

              <form onSubmit={handleMemberLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="mem-id"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-slate-400"
                  >
                    Email atau Username Instagram
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                    <input
                      id="mem-id"
                      type="text"
                      required
                      value={memberIdentifier}
                      onChange={(e) => setMemberIdentifier(e.target.value)}
                      placeholder="email@kamu.com atau @username_ig"
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-3 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mem-pass"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#6E6E73] dark:text-slate-400"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                    <input
                      id="mem-pass"
                      type="password"
                      required
                      value={memberPassword}
                      onChange={(e) => setMemberPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-3 pl-11 pr-4 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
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
                  className="liquid-glass-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Masuk...
                    </>
                  ) : (
                    "Masuk sebagai Member"
                  )}
                </button>

                <p className="text-center text-xs text-[#6E6E73] dark:text-slate-400">
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("member_register")}
                    className="font-bold hover:underline"
                    style={{ color: "var(--accent-color)" }}
                  >
                    Daftar Member Gratis (+{WELCOME_BONUS_POINTS} Poin) →
                  </button>
                </p>
              </form>
            </div>
          )}

          {/* MODE 2: MEMBER REGISTER */}
          {mode === "member_register" && (
            <div className="mt-6 space-y-3.5">
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  Gratis selamanya! Langsung dapat{" "}
                  <strong>+{WELCOME_BONUS_POINTS} Poin Sambutan</strong>, akses
                  Member Area, peringkat member &amp; tukar desain gratis!
                </span>
              </div>

              <button
                type="button"
                onClick={handleGoogleButtonClick}
                className="flex w-full items-center justify-center gap-3 rounded-full border border-black/12 bg-white px-5 py-3 text-sm font-bold text-[#1D1D1F] shadow-sm transition-all hover:bg-[#F5F5F7] active:scale-[0.98] dark:border-white/15 dark:bg-[#111C35] dark:text-white dark:hover:bg-[#162444]"
              >
                <GoogleLogoSvg className="h-5 w-5" />
                <span>Daftar Cepat dengan Google</span>
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-black/10 dark:border-white/10" />
                <span className="mx-3 shrink text-[11px] font-semibold text-[#86868B] dark:text-slate-400">
                  atau daftar manual
                </span>
                <div className="flex-grow border-t border-black/10 dark:border-white/10" />
              </div>

              <form onSubmit={handleMemberRegister} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                      Username Instagram <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                      <input
                        type="text"
                        required
                        value={regIg}
                        onChange={(e) => setRegIg(e.target.value)}
                        placeholder="@username_ig"
                        className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                      Username TikTok (Opsional)
                    </label>
                    <div className="relative">
                      <Music2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                      <input
                        type="text"
                        value={regTiktok}
                        onChange={(e) => setRegTiktok(e.target.value)}
                        placeholder="@username_tiktok"
                        className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                      No. WhatsApp (Opsional)
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />
                      <input
                        type="tel"
                        value={regWa}
                        onChange={(e) => setRegWa(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                    Password <span className="text-rose-500">*</span>{" "}
                    <span className="font-normal text-[#86868B]">
                      (min. 6 karakter)
                    </span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Buat password akunmu"
                      className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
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
                  className="liquid-glass-btn-primary mt-1 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mendaftarkan Akun...
                    </>
                  ) : (
                    `Daftar Sekarang & Klaim +${WELCOME_BONUS_POINTS} Poin ✨`
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Guest Checkout Reminder */}
          <div className="mt-6 border-t border-black/[0.06] pt-4 text-center dark:border-sky-200/10">
            <p className="text-xs text-[#6E6E73] dark:text-slate-400">
              Tidak wajib daftar akun untuk memesan.{" "}
              <Link
                href="/?order=1"
                className="font-bold text-[#1D1D1F] underline decoration-black/25 underline-offset-2 hover:opacity-75 dark:text-white dark:decoration-white/30"
              >
                Langsung Order sebagai Tamu →
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Google Quick-Connect Modal (Local Preview Mode) */}
      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
          onClick={() => setGoogleModalOpen(false)}
        >
          <div
            className="liquid-glass-modal relative w-full max-w-md rounded-[32px] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setGoogleModalOpen(false)}
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition-colors hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/10 dark:text-slate-300 dark:hover:text-white"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-black/10 dark:bg-[#111C35] dark:ring-white/15">
                <GoogleLogoSvg className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#1D1D1F] dark:text-white">
                  Lanjutkan dengan Google
                </h2>
                <p className="text-xs text-[#6E6E73] dark:text-slate-400">
                  Masuk atau daftar akun Member ALAMDA CREACTIVE STUDIO dalam 1
                  langkah
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-sky-500/20 bg-sky-500/[0.08] p-3 text-[11px] leading-relaxed text-sky-900 dark:text-sky-200">
              <strong>Mode Preview Lokal:</strong> Isi akun Google kamu untuk
              mencoba alur daftar/login Google langsung di lokal. Saat deploy,
              cukup isi <code>GOOGLE_CLIENT_ID</code> &amp;{" "}
              <code>GOOGLE_CLIENT_SECRET</code> di <code>.env.local</code> agar
              otomatis terhubung ke Google OAuth asli.
            </div>

            <form onSubmit={handleLocalGoogleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                  Alamat Gmail / Google <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
                  <input
                    type="email"
                    required
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="nama.kamu@gmail.com"
                    className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Nama tampilan akun Google kamu"
                  className="w-full rounded-2xl border border-black/10 bg-white/90 px-4 py-2.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D1D1F] dark:text-slate-200">
                  Username Instagram{" "}
                  <span className="font-normal text-[#86868B]">
                    (Opsional, bisa diubah nanti di profil)
                  </span>
                </label>
                <div className="relative">
                  <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                  <input
                    type="text"
                    value={googleIg}
                    onChange={(e) => setGoogleIg(e.target.value)}
                    placeholder="@username_ig"
                    className="w-full rounded-2xl border border-black/10 bg-white/90 py-2.5 pl-10 pr-3.5 text-sm text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-sky-200/15 dark:bg-[#0E1629] dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              {googleError && (
                <p className="rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  {googleError}
                </p>
              )}

              <button
                type="submit"
                disabled={googleSubmitting}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#1D1D1F] py-3 text-sm font-bold text-white transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60 dark:bg-sky-400 dark:text-[#081020]"
              >
                {googleSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menghubungkan Akun Google...
                  </>
                ) : (
                  <>
                    <GoogleLogoSvg className="h-4 w-4" />
                    Lanjutkan ke Member Club
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
