import React from "react";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getAdminSession } from "@/lib/admin-auth";
import {
  fetchAllMembersAdmin,
  fetchAllOrdersAdmin,
  fetchAllPointTransactionsAdmin,
  fetchAllPortfoliosAdmin,
  fetchMemberShowcases,
  fetchSettings,
  fetchTestimonials,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    redirect("/admin/login");
  }

  const [
    portfolios,
    settings,
    testimonials,
    orders,
    members,
    pointTransactions,
    memberShowcases,
  ] = await Promise.all([
    fetchAllPortfoliosAdmin(),
    fetchSettings(),
    fetchTestimonials(),
    fetchAllOrdersAdmin(),
    fetchAllMembersAdmin(),
    fetchAllPointTransactionsAdmin(),
    fetchMemberShowcases(),
  ]);

  const newOrdersCount = orders.filter((o) => o.status === "baru").length;

  return (
    <AdminDashboardClient
      initialPortfolios={portfolios}
      initialSettings={settings}
      initialTestimonials={testimonials}
      initialOrders={orders}
      initialMembers={members}
      initialPointTransactions={pointTransactions}
      initialMemberShowcases={memberShowcases}
      totalOrdersCount={orders.length}
      newOrdersCount={newOrdersCount}
      adminEmail={session.email || undefined}
      storageMode={session.mode}
    />
  );
}
