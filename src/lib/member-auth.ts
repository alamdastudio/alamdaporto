import crypto from "crypto";
import { cookies } from "next/headers";
import { MemberAccount, MemberPublic } from "@/types/database";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const MEMBER_COOKIE_NAME = "daofeed_member_session";
const MEMBER_SNAP_COOKIE_NAME = "daofeed_member_snap";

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

function signPayload(payload: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

function verifyPayload(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  if (sig.length !== expected.length) return null;
  const ok = crypto.timingSafeEqual(
    Buffer.from(sig, "utf8"),
    Buffer.from(expected, "utf8")
  );
  return ok ? payload : null;
}

export function toPublicMember(account: MemberAccount): MemberPublic {
  const { password_hash: _ignored, ...rest } = account;
  void _ignored;
  return rest;
}

interface SignedMemberSnapshot {
  id: string;
  member_code: string;
  full_name: string;
  email: string;
  instagram_username: string;
  tiktok_username?: string | null;
  whatsapp_number?: string | null;
  points_balance: number;
  lifetime_points: number;
  created_at: string;
}

function encodeMemberSnapshot(member: MemberPublic): string {
  const snap: SignedMemberSnapshot = {
    id: member.id,
    member_code: member.member_code,
    full_name: member.full_name,
    email: member.email,
    instagram_username: member.instagram_username,
    tiktok_username: member.tiktok_username || null,
    whatsapp_number: member.whatsapp_number || null,
    points_balance: member.points_balance,
    lifetime_points: member.lifetime_points,
    created_at: member.created_at,
  };
  const b64 = Buffer.from(JSON.stringify(snap), "utf8").toString("base64url");
  return signPayload(b64);
}

function decodeMemberSnapshot(token: string): MemberPublic | null {
  const b64 = verifyPayload(token);
  if (!b64) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(b64, "base64url").toString("utf8")
    ) as SignedMemberSnapshot;
    if (!parsed?.id || !parsed?.email || !parsed?.full_name) return null;
    return {
      id: parsed.id,
      member_code: parsed.member_code,
      full_name: parsed.full_name,
      email: parsed.email,
      instagram_username: parsed.instagram_username || "",
      tiktok_username: parsed.tiktok_username || null,
      whatsapp_number: parsed.whatsapp_number || null,
      bio: null,
      avatar_url: null,
      auth_provider: "email",
      google_sub: null,
      points_balance: parsed.points_balance ?? 20,
      lifetime_points: parsed.lifetime_points ?? 20,
      vouchers: [],
      created_at: parsed.created_at || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function setMemberSessionCookie(
  memberId: string,
  memberSnapshot?: MemberPublic
): Promise<void> {
  const cookieStore = await cookies();
  const baseOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  };

  cookieStore.set(MEMBER_COOKIE_NAME, signPayload(memberId), baseOpts);

  if (memberSnapshot && !isSupabaseConfigured()) {
    cookieStore.set(
      MEMBER_SNAP_COOKIE_NAME,
      encodeMemberSnapshot(memberSnapshot),
      baseOpts
    );
  }
}

export async function clearMemberSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(MEMBER_COOKIE_NAME);
  cookieStore.delete(MEMBER_SNAP_COOKIE_NAME);
}

export async function getMemberSession(): Promise<MemberPublic | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(MEMBER_COOKIE_NAME)?.value;
  if (!raw) return null;

  const memberId = verifyPayload(raw);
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

  const store = await readStoreAsync();
  const found = store.members.find((m) => m.id === memberId);
  if (found) {
    return toPublicMember(found);
  }

  // Fallback for stateless Vercel serverless instances before Supabase is connected:
  // re-hydrate from the HMAC-signed session snapshot cookie seamlessly
  const snapRaw = cookieStore.get(MEMBER_SNAP_COOKIE_NAME)?.value;
  if (snapRaw) {
    const recovered = decodeMemberSnapshot(snapRaw);
    if (recovered && recovered.id === memberId) {
      const hydratedAccount: MemberAccount = {
        ...recovered,
        password_hash: "",
      };
      await writeStoreAsync({
        ...store,
        members: [hydratedAccount, ...store.members],
      });
      return recovered;
    }
  }

  return null;
}
