import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  findOrCreateGoogleMember,
  isGoogleOAuthConfigured,
} from "@/lib/google-oauth";
import { setMemberSessionCookie } from "@/lib/member-auth";

const GOOGLE_STATE_COOKIE = "daofeed_google_oauth_state";

/**
 * GET /api/member/auth/google
 * Starts real Google OAuth 2.0 redirect flow when GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET are configured.
 */
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/login?google_local=1`);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
  });

  const redirectUri = `${origin}/api/member/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}

/**
 * POST /api/member/auth/google
 * Local Preview / Development Google quick-connect when GOOGLE_CLIENT_ID is not yet configured.
 * Automatically disabled in production once real Google OAuth env keys are set.
 */
export async function POST(req: Request) {
  if (isGoogleOAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google OAuth live sudah aktif. Gunakan tombol Lanjutkan dengan Google.",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      full_name?: string;
      instagram_username?: string;
      avatar_url?: string | null;
    };

    const email = (body.email || "").trim().toLowerCase();
    const fullName = (body.full_name || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Masukkan alamat Gmail / email Google yang valid." },
        { status: 400 }
      );
    }

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: "Masukkan nama lengkap akun Google kamu." },
        { status: 400 }
      );
    }

    const { member, isNew } = await findOrCreateGoogleMember({
      email,
      fullName,
      avatarUrl: body.avatar_url || null,
      googleSub: `local-google-${email}`,
      instagramUsername: body.instagram_username,
    });

    await setMemberSessionCookie(member.id);
    return NextResponse.json(
      { ok: true, member, isNew },
      { status: isNew ? 201 : 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menghubungkan akun Google.",
      },
      { status: 400 }
    );
  }
}
