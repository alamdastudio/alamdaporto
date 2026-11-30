import React from "react";
import { redirect } from "next/navigation";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import {
  getAdminSession,
  hasValidAdminGate,
  verifyAdminAccessCode,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; code?: string }>;
}

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const { next, code } = await searchParams;
  const safeNext = next && next.startsWith("/admin") ? next : "/admin";

  const session = await getAdminSession();
  if (session.isAdmin) {
    redirect(safeNext);
  }

  const gateAlreadyOpen = await hasValidAdminGate();
  const validQueryCode = Boolean(code && verifyAdminAccessCode(code));

  return (
    <AdminLoginClient
      nextPath={safeNext}
      initialGateUnlocked={gateAlreadyOpen || validQueryCode}
      prefilledCode={validQueryCode ? code : ""}
    />
  );
}
