import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  findOrCreateGoogleMember,
  isGoogleOAuthConfigured,
} from "@/lib/google-oauth";
import { setMemberSessionCookie } from "@/lib/member-auth";

const GOOGLE_STATE_COOKIE = "daofeed_google_oauth_state";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/login?error=google_not_configured`);
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const cookieStore = await cookies();
  const savedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  cookieStore.delete(GOOGLE_STATE_COOKIE);

  if (oauthError || !code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/login?error=google_cancelled`);
  }

  try {
    const redirectUri = `${origin}/api/member/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${origin}/login?error=google_token_failed`);
    }

    const userRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    const profile = (await userRes.json()) as GoogleUserInfo;
    if (!userRes.ok || !profile.email) {
      return NextResponse.redirect(`${origin}/login?error=google_profile_failed`);
    }

    const { member, isNew } = await findOrCreateGoogleMember({
      email: profile.email,
      fullName: profile.name || profile.email.split("@")[0],
      avatarUrl: profile.picture || null,
      googleSub: profile.sub || null,
    });

    await setMemberSessionCookie(member.id);
    return NextResponse.redirect(
      isNew ? `${origin}/member?welcome=1` : `${origin}/member`
    );
  } catch {
    return NextResponse.redirect(`${origin}/login?error=google_failed`);
  }
}
