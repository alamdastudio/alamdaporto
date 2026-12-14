import { NextResponse } from "next/server";
import { readStoreAsync } from "@/lib/local-store";
import {
  clearMemberSessionCookie,
  getMemberSession,
  setMemberSessionCookie,
  toPublicMember,
  verifyPassword,
} from "@/lib/member-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MemberAccount } from "@/types/database";

export async function GET() {
  const member = await getMemberSession();
  return NextResponse.json({ member });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      identifier?: string; // email or @instagram
      password?: string;
    };
    const identifier = (body.identifier || "").trim().toLowerCase();
    const password = body.password || "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email / username IG dan password wajib diisi." },
        { status: 400 }
      );
    }

    const normalizedIg = identifier.startsWith("@")
      ? identifier
      : `@${identifier}`;

    let account: MemberAccount | null = null;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: byEmail } = await supabase
        .from("members")
        .select("*")
        .eq("email", identifier)
        .maybeSingle();

      if (byEmail) {
        account = byEmail as MemberAccount;
      } else {
        const { data: byIg } = await supabase
          .from("members")
          .select("*")
          .ilike("instagram_username", normalizedIg)
          .maybeSingle();
        if (byIg) account = byIg as MemberAccount;
      }
    } else {
      const store = await readStoreAsync();
      account =
        store.members.find(
          (m) =>
            m.email.toLowerCase() === identifier ||
            m.instagram_username.toLowerCase() === normalizedIg
        ) || null;
    }

    if (!account || !verifyPassword(password, account.password_hash)) {
      return NextResponse.json(
        { error: "Email / username IG atau password salah." },
        { status: 401 }
      );
    }

    const publicMember = toPublicMember(account);
    await setMemberSessionCookie(account.id, publicMember);
    return NextResponse.json({ ok: true, member: publicMember });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses login member." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  await clearMemberSessionCookie();
  return NextResponse.json({ ok: true });
}
