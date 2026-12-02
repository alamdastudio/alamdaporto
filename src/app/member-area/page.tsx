import React from "react";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import {
  fetchMemberLeaderboard,
  fetchMemberOrders,
  fetchMemberShowcaseComments,
  fetchMemberShowcases,
  fetchSettings,
} from "@/lib/data";
import { MemberAreaClient } from "@/components/member/MemberAreaClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Member Area | ALAMDA CREACTIVE STUDIO",
  description:
    "Ruang komunitas khusus Member ALAMDA CREACTIVE STUDIO untuk berbagi hasil desain orderan, saling like & komentar, melihat peringkat member tersering, dan klaim bonus poin.",
};

export default async function MemberAreaPage() {
  const [member, adminSession, showcases, comments, settings] =
    await Promise.all([
      getMemberSession(),
      getAdminSession(),
      fetchMemberShowcases(),
      fetchMemberShowcaseComments(),
      fetchSettings(),
    ]);

  const [leaderboardData, memberOrders] = await Promise.all([
    fetchMemberLeaderboard(member?.id),
    member ? fetchMemberOrders(member.id) : Promise.resolve([]),
  ]);

  return (
    <MemberAreaClient
      initialShowcases={showcases}
      initialComments={comments}
      initialLeaderboard={leaderboardData}
      initialMember={member}
      initialMemberOrders={memberOrders}
      isAdmin={adminSession.isAdmin}
      settings={settings}
    />
  );
}
