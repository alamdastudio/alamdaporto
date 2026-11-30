import React from "react";
import { redirect } from "next/navigation";
import { getMemberSession } from "@/lib/member-auth";
import { isGoogleOAuthConfigured } from "@/lib/google-oauth";
import { UnifiedAuthClient } from "@/components/auth/UnifiedAuthClient";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const member = await getMemberSession();
  if (member) {
    redirect("/member");
  }
  return (
    <UnifiedAuthClient
      initialMode="member_register"
      googleOAuthReady={isGoogleOAuthConfigured()}
    />
  );
}
