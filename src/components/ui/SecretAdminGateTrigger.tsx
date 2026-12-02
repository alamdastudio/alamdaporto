"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldCheck, X } from "lucide-react";

export const OPEN_ADMIN_GATE_EVENT = "alamda:open-admin-gate";

export function SecretAdminGateTrigger() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const openModal = () => {
      setCode("");
      setError("");
      setOpen(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Secret keyboard shortcut: Ctrl + Shift + A (Windows/Mac) or Cmd + Shift + .
      const isCtrlShiftA =
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "a" &&
        !e.altKey;
      const isCmdShiftDot = e.metaKey && e.shiftKey && e.key === ".";
      if (isCtrlShiftA || isCmdShiftDot) {
        e.preventDefault();
        openModal();
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_ADMIN_GATE_EVENT, openModal);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_ADMIN_GATE_EVENT, openModal);
    };
  }, []);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/access-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Kode akses khusus tidak valid.");
        setLoading(false);
        return;
      }
      setOpen(false);
      setLoading(false);
      router.push("/admin/login");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi.");
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
      onClick={() => setOpen(false)}
    >
      <div
        className="liquid-glass-modal relative w-full max-w-sm rounded-[30px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] transition-colors hover:bg-black/10 hover:text-[#1D1D1F] dark:bg-white/10 dark:text-slate-300 dark:hover:text-white sm:h-9 sm:w-9"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="liquid-glass-btn-primary flex h-11 w-11 items-center justify-center rounded-2xl text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#1D1D1F] dark:text-white">
              Akses Khusus Studio
            </h2>
            <p className="text-[11px] text-[#6E6E73] dark:text-slate-400">
              ALAMDA CREACTIVE STUDIO · Verifikasi Kode
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]" />
            <input
              type="password"
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Masukkan kode akses khusus"
              className="w-full rounded-2xl border border-black/10 bg-white/90 py-3 pl-10 pr-4 text-sm tracking-widest text-[#1D1D1F] outline-none focus:border-sky-500/50 dark:border-white/12 dark:bg-[#222224] dark:text-white"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="liquid-glass-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-bold text-white disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              "Lanjut ke Login Administrator"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
