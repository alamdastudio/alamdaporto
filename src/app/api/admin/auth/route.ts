import { NextResponse } from "next/server";
import {
  clearAdminGateCookie,
  getAdminSession,
  hasValidAdminGate,
  loginLocalAdmin,
  logoutLocalAdmin,
  verifyAdminAccessCode,
} from "@/lib/admin-auth";
import {
  getSupabaseServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json(session);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      accessCode?: string;
    };
    const email = (body.email || "").trim();
    const password = body.password || "";

    const gateUnlocked =
      (await hasValidAdminGate()) ||
      Boolean(body.accessCode && verifyAdminAccessCode(body.accessCode));

    if (!gateUnlocked) {
      return NextResponse.json(
        { error: "Kode akses khusus diperlukan untuk masuk sebagai Administrator." },
        { status: 403 }
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (!error && data.user) {
          return NextResponse.json({
            ok: true,
            email: data.user.email,
            mode: "supabase",
          });
        }
      }

      // If SUPABASE_SERVICE_ROLE_KEY is configured (standard on Vercel Supabase integration),
      // allow studio admin credentials after passing the ALAMDA2026 gate so Admin is never locked out.
      if (getSupabaseServiceRoleKey()) {
        const fallback = await loginLocalAdmin(email, password);
        if (fallback.ok) {
          return NextResponse.json({
            ok: true,
            email,
            mode: "supabase",
          });
        }
      }

      return NextResponse.json(
        {
          error:
            "Email atau password salah. Gunakan akun Supabase Auth atau kredensial Admin studio.",
        },
        { status: 401 }
      );
    }

    const res = await loginLocalAdmin(email, password);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 401 });
    }

    return NextResponse.json({
      ok: true,
      email,
      mode: "local",
    });
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    await supabase?.auth.signOut();
  }
  await logoutLocalAdmin();
  await clearAdminGateCookie();
  return NextResponse.json({ ok: true });
}
