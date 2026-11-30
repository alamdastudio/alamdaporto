import React from "react";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import {
  fetchMemberLeaderboard,
  fetchMemberOrders,
  fetchMemberShowcases,
  fetchSettings,
} from "@/lib/data";
import { MemberAreaClient } from "@/components/member/MemberAreaClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Member Area — ALAMDA CREACTIVE STUDIO",
  description:
    "Ruang komunitas khusus Member ALAMDA CREACTIVE STUDIO untuk berbagi hasil desain orderan, melihat peringkat member tersering, dan klaim bonus poin.",
};

export default async function MemberAreaPage() {
  const [member, adminSession, showcases, settings] = await Promise.all([
    getMemberSession(),
    getAdminSession(),
    fetchMemberShowcases(),
    fetchSettings(),
  ]);

  const [leaderboardData, memberOrders] = await Promise.all([
    fetchMemberLeaderboard(member?.id),
    member ? fetchMemberOrders(member.id) : Promise.resolve([]),
  ]);

  return (
    <MemberAreaClient
      initialShowcases={showcases}
      initialLeaderboard={leaderboardData}
      initialMember={member}
      initialMemberOrders={memberOrders}
      isAdmin={adminSession.isAdmin}
      settings={settings}
    />
  );
}
