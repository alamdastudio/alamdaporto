import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import {
  fetchAllMembersAdmin,
  fetchAllOrdersAdmin,
  fetchAllPointTransactionsAdmin,
  fetchMemberShowcases,
  fetchSettings,
} from "@/lib/data";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    redirect("/admin/login?next=/admin/orders");
  }

  const [orders, members, memberShowcases, pointTransactions, settings] =
    await Promise.all([
      fetchAllOrdersAdmin(),
      fetchAllMembersAdmin(),
      fetchMemberShowcases(),
      fetchAllPointTransactionsAdmin(),
      fetchSettings(),
    ]);

  return (
    <AdminOrdersClient
      initialOrders={orders}
      initialMembers={members}
      initialMemberShowcases={memberShowcases}
      initialPointTransactions={pointTransactions}
      settings={settings}
      adminEmail={session.email || undefined}
      storageMode={session.mode}
    />
  );
}
