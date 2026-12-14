import crypto from "crypto";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const LOCAL_COOKIE_NAME = "daofeed_admin_session";
const ADMIN_GATE_COOKIE_NAME = "daofeed_admin_gate";

function getLocalAdminCredentials() {
  return {
    email: (process.env.ADMIN_EMAIL || "admin@daofeed.id").trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "daofeed123",
  };
}

export function getAdminAccessCode(): string {
  return (process.env.ADMIN_ACCESS_CODE || "ALAMDA2026").trim();
}

export function verifyAdminAccessCode(input: string): boolean {
  const expected = getAdminAccessCode().toUpperCase();
  const actual = (input || "").trim().toUpperCase();
  if (!expected || actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(actual, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

function createGateToken(): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`gate:${getAdminAccessCode().toUpperCase()}`)
    .digest("hex");
  return sig;
}

export async function setAdminGateCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_GATE_COOKIE_NAME, createGateToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 30, // 30 minutes
  });
}

export async function clearAdminGateCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_GATE_COOKIE_NAME);
}

export async function hasValidAdminGate(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_GATE_COOKIE_NAME)?.value;
  if (!token) return false;
  const expected = createGateToken();
  if (token.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(token, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    `daofeed-local-secret-${getLocalAdminCredentials().email}-${getLocalAdminCredentials().password}`
  );
}

function createSignedToken(email: string): string {
  const hmac = crypto
    .createHmac("sha256", getSigningSecret())
    .update(email)
    .digest("hex");
  return Buffer.from(`${email}|${hmac}`).toString("base64url");
}

function verifySignedToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [email, sig] = decoded.split("|");
    if (!email || !sig) return null;
    const expected = crypto
      .createHmac("sha256", getSigningSecret())
      .update(email)
      .digest("hex");
    if (
      sig.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return email;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AdminSessionInfo {
  isAdmin: boolean;
  email: string | null;
  mode: "supabase" | "local";
}

export async function getAdminSession(): Promise<AdminSessionInfo> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data } = (await supabase?.auth.getUser()) || {
      data: { user: null },
    };
    if (data?.user) {
      return {
        isAdmin: true,
        email: data.user.email || null,
        mode: "supabase",
      };
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_COOKIE_NAME)?.value;
  if (!token) {
    return {
      isAdmin: false,
      email: null,
      mode: isSupabaseConfigured() ? "supabase" : "local",
    };
  }

  const verifiedEmail = verifySignedToken(token);
  return {
    isAdmin: Boolean(verifiedEmail),
    email: verifiedEmail,
    mode: isSupabaseConfigured() ? "supabase" : "local",
  };
}

export async function loginLocalAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const creds = getLocalAdminCredentials();
  if (
    email.trim().toLowerCase() !== creds.email ||
    password !== creds.password
  ) {
    return {
      ok: false,
      error: `Email atau password salah. Default lokal: ${creds.email} / ${creds.password}`,
    };
  }

  const cookieStore = await cookies();
  const token = createSignedToken(creds.email);
  cookieStore.set(LOCAL_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 hari
  });

  return { ok: true };
}

export async function logoutLocalAdmin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(LOCAL_COOKIE_NAME);
}
