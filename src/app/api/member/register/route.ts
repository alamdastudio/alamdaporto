import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import {
  hashPassword,
  setMemberSessionCookie,
  toPublicMember,
} from "@/lib/member-auth";
import { generateMemberCode, WELCOME_BONUS_POINTS } from "@/lib/loyalty";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MemberAccount, PointTransaction } from "@/types/database";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      full_name?: string;
      email?: string;
      instagram_username?: string;
      tiktok_username?: string;
      whatsapp_number?: string;
      password?: string;
    };

    const fullName = (body.full_name || "").trim().slice(0, 100);
    const email = (body.email || "").trim().toLowerCase().slice(0, 120);
    const rawIg = (body.instagram_username || "").trim().slice(0, 80);
    const rawTiktok = (body.tiktok_username || "").trim().slice(0, 80);
    const whatsapp = (body.whatsapp_number || "").trim().slice(0, 30);
    const password = body.password || "";

    if (!fullName || !email || !rawIg) {
      return NextResponse.json(
        { error: "Nama lengkap, email, dan username Instagram wajib diisi." },
        { status: 400 }
      );
    }

    if (!email.includes("@")) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const instagram = rawIg.startsWith("@") ? rawIg : `@${rawIg}`;
    const tiktok = rawTiktok
      ? rawTiktok.startsWith("@")
        ? rawTiktok
        : `@${rawTiktok}`
      : null;

    const nowIso = new Date().toISOString();
    const passwordHash = hashPassword(password);
    const memberCode = generateMemberCode();

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: existing } = await supabase
        .from("members")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          { error: "Email ini sudah terdaftar sebagai Member. Silakan login." },
          { status: 409 }
        );
      }

      const { data: created, error } = await supabase
        .from("members")
        .insert({
          member_code: memberCode,
          full_name: fullName,
          email,
          instagram_username: instagram,
          tiktok_username: tiktok,
          whatsapp_number: whatsapp || null,
          bio: null,
          avatar_url: null,
          auth_provider: "email",
          password_hash: passwordHash,
          points_balance: WELCOME_BONUS_POINTS,
          lifetime_points: WELCOME_BONUS_POINTS,
          vouchers: [],
        })
        .select()
        .single();

      if (error || !created) {
        return NextResponse.json(
          { error: error?.message || "Gagal mendaftar member." },
          { status: 500 }
        );
      }

      await supabase.from("point_transactions").insert({
        member_id: created.id,
        type: "bonus",
        points: WELCOME_BONUS_POINTS,
        description: "Bonus sambutan daftar Member ALAMDA CREACTIVE STUDIO",
      });

      await setMemberSessionCookie(created.id);
      revalidatePath("/");
      revalidatePath("/admin/orders");
      return NextResponse.json(
        { ok: true, member: toPublicMember(created as MemberAccount) },
        { status: 201 }
      );
    }

    const store = await readStoreAsync();
    if (store.members.some((m) => m.email.toLowerCase() === email)) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar sebagai Member. Silakan login." },
        { status: 409 }
      );
    }

    const newMember: MemberAccount = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      member_code: memberCode,
      full_name: fullName,
      email,
      instagram_username: instagram,
      tiktok_username: tiktok,
      whatsapp_number: whatsapp || null,
      bio: null,
      avatar_url: null,
      auth_provider: "email",
      google_sub: null,
      password_hash: passwordHash,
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
      description: "Bonus sambutan daftar Member ALAMDA CREACTIVE STUDIO",
      order_code: null,
      created_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      members: [newMember, ...store.members],
      pointTransactions: [welcomeTx, ...store.pointTransactions],
    });

    const publicMember = toPublicMember(newMember);
    await setMemberSessionCookie(newMember.id, publicMember);
    revalidatePath("/");
    revalidatePath("/member");
    revalidatePath("/member-area");
    revalidatePath("/admin/orders");
    return NextResponse.json(
      { ok: true, member: publicMember },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/member/register] Registration error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat pendaftaran member. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
