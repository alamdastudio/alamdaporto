import React from "react";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getAdminSession } from "@/lib/admin-auth";
import {
  fetchAllPortfoliosAdmin,
  fetchSettings,
  fetchTestimonials,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    redirect("/admin/login");
  }

  const [portfolios, settings, testimonials] = await Promise.all([
    fetchAllPortfoliosAdmin(),
    fetchSettings(),
    fetchTestimonials(),
  ]);

  return (
    <AdminDashboardClient
      initialPortfolios={portfolios}
      initialSettings={settings}
      initialTestimonials={testimonials}
      adminEmail={session.email || undefined}
      storageMode={session.mode}
    />
  );
}
