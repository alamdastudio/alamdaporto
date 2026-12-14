import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { hashPassword, toPublicMember } from "@/lib/member-auth";
import { generateMemberCode, WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  MemberAccount,
  MemberPublic,
  PointTransaction,
} from "@/types/database";

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

function deriveInstagramHandle(email: string, provided?: string): string {
  const cleanProvided = (provided || "").trim().slice(0, 60);
  if (cleanProvided) {
    return cleanProvided.startsWith("@")
      ? cleanProvided
      : `@${cleanProvided}`;
  }
  const prefix = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, "")
    .slice(0, 28);
  return prefix ? `@${prefix}` : "@member";
}

export interface GoogleMemberInput {
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  googleSub?: string | null;
  instagramUsername?: string;
}

export async function findOrCreateGoogleMember(
  input: GoogleMemberInput
): Promise<{ member: MemberPublic; isNew: boolean }> {
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const fullName =
    input.fullName.trim().slice(0, 100) || email.split("@")[0] || "Member";
  const avatarUrl = input.avatarUrl ? input.avatarUrl.trim().slice(0, 500) : null;
  const googleSub = input.googleSub ? input.googleSub.trim().slice(0, 120) : null;
  const instagram = deriveInstagramHandle(email, input.instagramUsername);
  const nowIso = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      throw new Error("Database tidak tersedia.");
    }

    const { data: existingRow } = await supabase
      .from("members")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (existingRow) {
      const existing = existingRow as MemberAccount;
      const patch: Record<string, unknown> = {
        updated_at: nowIso,
      };
      if (!existing.avatar_url && avatarUrl) patch.avatar_url = avatarUrl;
      if (!existing.google_sub && googleSub) patch.google_sub = googleSub;
      if (!existing.auth_provider) patch.auth_provider = "google";

      const { data: updated } = await supabase
        .from("members")
        .update(patch)
        .eq("id", existing.id)
        .select()
        .single();

      return {
        member: toPublicMember((updated || existing) as MemberAccount),
        isNew: false,
      };
    }

    const randomSecret = crypto.randomBytes(24).toString("hex");
    const memberCode = generateMemberCode();
    const { data: created, error } = await supabase
      .from("members")
      .insert({
        member_code: memberCode,
        full_name: fullName,
        email,
        instagram_username: instagram,
        bio: null,
        avatar_url: avatarUrl,
        auth_provider: "google",
        google_sub: googleSub,
        password_hash: hashPassword(randomSecret),
        points_balance: WELCOME_BONUS_POINTS,
        lifetime_points: WELCOME_BONUS_POINTS,
        vouchers: [],
      })
      .select()
      .single();

    if (error || !created) {
      throw new Error(error?.message || "Gagal membuat akun Member Google.");
    }

    await supabase.from("point_transactions").insert({
      member_id: created.id,
      type: "bonus",
      points: WELCOME_BONUS_POINTS,
      description: "Bonus sambutan daftar via Google (Member Club)",
    });

    revalidatePath("/");
    revalidatePath("/member");
    revalidatePath("/admin/orders");
    return {
      member: toPublicMember(created as MemberAccount),
      isNew: true,
    };
  }

  // Local persistent mode
  const store = await readStoreAsync();
  const existing = store.members.find((m) => m.email.toLowerCase() === email);

  if (existing) {
    const updated: MemberAccount = {
      ...existing,
      avatar_url: existing.avatar_url || avatarUrl,
      google_sub: existing.google_sub || googleSub,
      auth_provider: existing.auth_provider || "google",
      updated_at: nowIso,
    };
    await writeStoreAsync({
      ...store,
      members: store.members.map((m) => (m.id === existing.id ? updated : m)),
    });
    revalidatePath("/");
    revalidatePath("/member");
    return { member: toPublicMember(updated), isNew: false };
  }

  const randomSecret = crypto.randomBytes(24).toString("hex");
  const newMember: MemberAccount = {
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    member_code: generateMemberCode(),
    full_name: fullName,
    email,
    instagram_username: instagram,
    tiktok_username: null,
    whatsapp_number: null,
    bio: null,
    avatar_url: avatarUrl,
    auth_provider: "google",
    google_sub: googleSub,
    password_hash: hashPassword(randomSecret),
    points_balance: WELCOME_BONUS_POINTS,
    lifetime_points: WELCOME_BONUS_POINTS,
    vouchers: [],
    created_at: nowIso,
    updated_at: nowIso,
  };

  const welcomeTx: PointTransaction = {
    id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    member_id: newMember.id,
    type: "bonus",
    points: WELCOME_BONUS_POINTS,
    description: "Bonus sambutan daftar via Google (Member Club)",
    order_code: null,
    created_at: nowIso,
  };

  await writeStoreAsync({
    ...store,
    members: [newMember, ...store.members],
    pointTransactions: [welcomeTx, ...store.pointTransactions],
  });

  revalidatePath("/");
  revalidatePath("/member");
  revalidatePath("/admin/orders");

  return { member: toPublicMember(newMember), isNew: true };
}
