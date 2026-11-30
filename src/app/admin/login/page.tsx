import React from "react";
import { redirect } from "next/navigation";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session.isAdmin) {
    redirect("/admin");
  }

  return <AdminLoginClient />;
}
