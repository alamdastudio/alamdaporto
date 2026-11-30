import React from "react";
import { redirect } from "next/navigation";
import { getMemberSession } from "@/lib/member-auth";
import { isGoogleOAuthConfigured } from "@/lib/google-oauth";
import {
  AuthTabMode,
  UnifiedAuthClient,
} from "@/components/auth/UnifiedAuthClient";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ tab?: string; next?: string; error?: string }>;
}

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_cancelled: "Login Google dibatalkan. Silakan coba lagi.",
  google_token_failed: "Gagal memverifikasi token Google. Coba beberapa saat lagi.",
  google_profile_failed: "Gagal mengambil profil akun Google kamu.",
  google_failed: "Terjadi kendala saat masuk dengan Google.",
  google_not_configured: "Google OAuth belum dikonfigurasi di server.",
};

export default async function UnifiedLoginPage({
  searchParams,
}: LoginPageProps) {
  const { tab, next, error } = await searchParams;
  const initialMode: AuthTabMode =
    tab === "register" ? "member_register" : "member_login";

  const member = await getMemberSession();
  if (member) {
    redirect("/member");
  }

  return (
    <UnifiedAuthClient
      initialMode={initialMode}
      nextPath={next}
      googleOAuthReady={isGoogleOAuthConfigured()}
      initialError={error ? GOOGLE_ERROR_MESSAGES[error] || "" : ""}
    />
  );
}
