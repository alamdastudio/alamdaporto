import React from "react";
import { redirect } from "next/navigation";
import { getMemberSession } from "@/lib/member-auth";
import {
  fetchMemberLeaderboard,
  fetchMemberOrders,
  fetchMemberPointTransactions,
  fetchMemberShowcases,
  fetchSettings,
} from "@/lib/data";
import { MemberDashboardClient } from "@/components/member/MemberDashboardClient";

export const dynamic = "force-dynamic";

export default async function MemberPage() {
  const member = await getMemberSession();
  if (!member) {
    redirect("/login?next=/member");
  }

  const [orders, pointTransactions, leaderboardData, memberShowcases, settings] =
    await Promise.all([
      fetchMemberOrders(member.id),
      fetchMemberPointTransactions(member.id),
      fetchMemberLeaderboard(member.id),
      fetchMemberShowcases(member.id),
      fetchSettings(),
    ]);

  return (
    <MemberDashboardClient
      initialMember={member}
      initialOrders={orders}
      initialTransactions={pointTransactions}
      initialLeaderboard={leaderboardData}
      initialMemberShowcases={memberShowcases}
      whatsappNumber={settings.whatsapp_number}
    />
  );
}
