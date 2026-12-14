import React from "react";
import {
  fetchPublishedPortfolios,
  fetchTestimonials,
} from "@/lib/data";
import { getAdminSession } from "@/lib/admin-auth";
import { getStorageBackendMode } from "@/lib/local-store";
import { HomeClientShell } from "@/components/sections/HomeClientShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [portfolios, testimonials, adminSession] = await Promise.all([
    fetchPublishedPortfolios(),
    fetchTestimonials(),
    getAdminSession(),
  ]);

  return (
    <HomeClientShell
      initialPortfolios={portfolios}
      initialTestimonials={testimonials}
      initialIsAdmin={adminSession.isAdmin}
      storageMode={getStorageBackendMode()}
    />
  );
}
