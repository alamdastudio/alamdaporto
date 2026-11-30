import crypto from "crypto";
import { cookies } from "next/headers";
import { MemberAccount, MemberPublic } from "@/types/database";
import { readLocalStore } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const MEMBER_COOKIE_NAME = "daofeed_member_session";

function getSigningSecret(): string {
  return (
    process.env.MEMBER_SESSION_SECRET ||
    process.env.ADMIN_DEMO_PASSWORD ||
    "daofeed-member-secret-key-v1"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const derivedBuf = Buffer.from(derivedHex, "hex");
  if (expectedBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, derivedBuf);
}

function signMemberId(memberId: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(memberId)
    .digest("hex");
  return `${memberId}.${sig}`;
}

function verifyMemberToken(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const memberId = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(memberId)
    .digest("hex");
  if (sig.length !== expected.length) return null;
  const ok = crypto.timingSafeEqual(
    Buffer.from(sig, "utf8"),
    Buffer.from(expected, "utf8")
  );
  return ok ? memberId : null;
}

export function toPublicMember(account: MemberAccount): MemberPublic {
  const { password_hash: _ignored, ...rest } = account;
  void _ignored;
  return rest;
}

export async function setMemberSessionCookie(memberId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(MEMBER_COOKIE_NAME, signMemberId(memberId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearMemberSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(MEMBER_COOKIE_NAME);
}

export async function getMemberSession(): Promise<MemberPublic | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(MEMBER_COOKIE_NAME)?.value;
  if (!raw) return null;

  const memberId = verifyMemberToken(raw);
  if (!memberId) return null;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      if (!supabase) return null;
      const { data } = await supabase
        .from("members")
        .select("*")
        .eq("id", memberId)
        .maybeSingle();
      if (!data) return null;
      return toPublicMember(data as MemberAccount);
    } catch {
      return null;
    }
  }

  const store = readLocalStore();
  const found = store.members.find((m) => m.id === memberId);
  return found ? toPublicMember(found) : null;
}
