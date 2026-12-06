import React from "react";
import type { Metadata } from "next";
import {
  fetchCommentsByPortfolioId,
  fetchPortfolioBySlugOrId,
} from "@/lib/data";
import { getAdminSession } from "@/lib/admin-auth";
import { PortfolioDetailClient } from "@/components/portfolio/PortfolioDetailClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await fetchPortfolioBySlugOrId(slug);
  if (!portfolio) {
    return {
      title: "Portofolio | ALAMDA CREACTIVE STUDIO",
    };
  }
  return {
    title: `${portfolio.title} | ALAMDA CREACTIVE STUDIO`,
    description: portfolio.caption.slice(0, 155),
  };
}

export default async function PortfolioDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const portfolio = await fetchPortfolioBySlugOrId(slug);
  const [initialComments, adminSession] = await Promise.all([
    portfolio ? fetchCommentsByPortfolioId(portfolio.id) : Promise.resolve([]),
    getAdminSession(),
  ]);

  return (
    <PortfolioDetailClient
      initialPortfolio={portfolio}
      initialComments={initialComments}
      isAdmin={adminSession.isAdmin}
      slug={slug}
    />
  );
}
