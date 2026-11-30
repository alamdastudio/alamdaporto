import React from "react";
import {
  fetchPublishedPortfolios,
  fetchTestimonials,
} from "@/lib/data";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import { HomeClientShell } from "@/components/sections/HomeClientShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [portfolios, testimonials, adminSession, memberSession] =
    await Promise.all([
      fetchPublishedPortfolios(),
      fetchTestimonials(),
      getAdminSession(),
      getMemberSession(),
    ]);

  return (
    <HomeClientShell
      initialPortfolios={portfolios}
      initialTestimonials={testimonials}
      initialIsAdmin={adminSession.isAdmin}
      initialMember={memberSession}
    />
  );
}
