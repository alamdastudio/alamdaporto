import {
  DEFAULT_SETTINGS,
  DUMMY_PORTFOLIOS,
  DUMMY_TESTIMONIALS,
} from "@/data/dummy-data";
import { readLocalStore } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  Portfolio,
  PortfolioComment,
  SiteSettings,
  Testimonial,
} from "@/types/database";

function normalizeSlides(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string");
  }
  return [];
}

function normalizePortfolioRow(row: Record<string, unknown>): Portfolio {
  return {
    ...(row as unknown as Portfolio),
    media_type: row.media_type === "instastory" ? "instastory" : "feed",
    likes_count: typeof row.likes_count === "number" ? row.likes_count : 0,
    slides: normalizeSlides(row.slides),
  };
}

export async function fetchCommentsByPortfolioId(
  portfolioId: string
): Promise<PortfolioComment[]> {
  if (!isSupabaseConfigured()) {
    const store = readLocalStore();
    return store.comments
      .filter((c) => c.portfolio_id === portfolioId)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("portfolio_comments")
      .select("*")
      .eq("portfolio_id", portfolioId)
      .order("created_at", { ascending: false });
    return (data as PortfolioComment[]) || [];
  } catch {
    return [];
  }
}

export async function fetchPublishedPortfolios(): Promise<Portfolio[]> {
  if (!isSupabaseConfigured()) {
    const store = readLocalStore();
    return store.portfolios.filter((p) => p.status === "published");
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DUMMY_PORTFOLIOS;

    const { data, error } = await supabase
      .from("portfolios")
      .select("*")
      .eq("status", "published")
      .order("posted_at", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data) {
      return DUMMY_PORTFOLIOS;
    }

    return data.map((row) =>
      normalizePortfolioRow(row as Record<string, unknown>)
    );
  } catch {
    return DUMMY_PORTFOLIOS;
  }
}

export async function fetchAllPortfoliosAdmin(): Promise<Portfolio[]> {
  if (!isSupabaseConfigured()) {
    return readLocalStore().portfolios;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DUMMY_PORTFOLIOS;

    const { data, error } = await supabase
      .from("portfolios")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return DUMMY_PORTFOLIOS;
    }

    return data.map((row) =>
      normalizePortfolioRow(row as Record<string, unknown>)
    );
  } catch {
    return DUMMY_PORTFOLIOS;
  }
}

export async function fetchPortfolioBySlugOrId(
  slugOrId: string
): Promise<Portfolio | null> {
  if (!isSupabaseConfigured()) {
    const store = readLocalStore();
    return (
      store.portfolios.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) || null
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return (
        DUMMY_PORTFOLIOS.find(
          (p) => p.slug === slugOrId || p.id === slugOrId
        ) || null
      );
    }

    const { data: bySlug } = await supabase
      .from("portfolios")
      .select("*")
      .eq("slug", slugOrId)
      .maybeSingle();

    if (bySlug) {
      return normalizePortfolioRow(bySlug as Record<string, unknown>);
    }

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(slugOrId)) {
      const { data: byId } = await supabase
        .from("portfolios")
        .select("*")
        .eq("id", slugOrId)
        .maybeSingle();

      if (byId) {
        return normalizePortfolioRow(byId as Record<string, unknown>);
      }
    }

    return (
      DUMMY_PORTFOLIOS.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) || null
    );
  } catch {
    return (
      DUMMY_PORTFOLIOS.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) || null
    );
  }
}

export async function fetchSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) {
    return readLocalStore().settings;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DEFAULT_SETTINGS;

    const { data, error } = await supabase
      .from("settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_SETTINGS;
    }

    return { ...DEFAULT_SETTINGS, ...data } as SiteSettings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function fetchTestimonials(): Promise<Testimonial[]> {
  if (!isSupabaseConfigured()) {
    return readLocalStore().testimonials;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DUMMY_TESTIMONIALS;

    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return DUMMY_TESTIMONIALS;
    }

    return data as Testimonial[];
  } catch {
    return DUMMY_TESTIMONIALS;
  }
}
