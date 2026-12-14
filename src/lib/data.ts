import {
  DEFAULT_SETTINGS,
  DUMMY_PORTFOLIOS,
  DUMMY_TESTIMONIALS,
} from "@/data/dummy-data";
import { readLocalStore, readStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import {
  ClientOrder,
  MemberAccount,
  MemberLeaderboardData,
  MemberLeaderboardEntry,
  MemberPublic,
  MemberShowcaseComment,
  MemberShowcasePost,
  PointTransaction,
  Portfolio,
  PortfolioComment,
  SiteSettings,
  SiteVisitEvent,
  Testimonial,
  VisitorAnalyticsSummary,
} from "@/types/database";
import { toPublicMember } from "@/lib/member-auth";
import { getMemberTier } from "@/lib/loyalty";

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
    const store = await readStoreAsync();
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

async function seedRealPortfoliosToSupabase(): Promise<Portfolio[] | null> {
  try {
    const adminSupabase = await createAdminSupabaseClient();
    if (!adminSupabase) return null;
    const bundled = readLocalStore().portfolios;
    if (!bundled || bundled.length === 0) return null;

    const rows = bundled.map((p) => ({
      title: p.title,
      slug: p.slug,
      category: p.category,
      media_type: p.media_type === "instastory" ? "instastory" : "feed",
      design_concept: p.design_concept || null,
      caption: p.caption || "",
      cover_image: p.cover_image || p.slides[0] || "",
      slides: p.slides || [],
      slide_count: p.slide_count || (p.slides || []).length || 1,
      instagram_url: p.instagram_url || null,
      status: p.status === "draft" ? "draft" : "published",
      is_featured_hero: Boolean(p.is_featured_hero),
      is_featured_autoplay: Boolean(p.is_featured_autoplay),
      likes_count: typeof p.likes_count === "number" ? p.likes_count : 0,
      posted_at: p.posted_at || new Date().toISOString().split("T")[0],
    }));

    let { data, error } = await adminSupabase
      .from("portfolios")
      .upsert(rows, { onConflict: "slug" })
      .select();

    if (error && /is_featured_autoplay/i.test(error.message)) {
      const fallbackRows = rows.map((row) => {
        const copy = { ...row } as Record<string, unknown>;
        delete copy.is_featured_autoplay;
        return copy;
      });
      const retry = await adminSupabase
        .from("portfolios")
        .upsert(fallbackRows, { onConflict: "slug" })
        .select();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) return null;
    return data.map((row) =>
      normalizePortfolioRow(row as Record<string, unknown>)
    );
  } catch {
    return null;
  }
}

export async function fetchPublishedPortfolios(): Promise<Portfolio[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return store.portfolios.filter((p) => p.status === "published");
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return readLocalStore().portfolios.filter((p) => p.status === "published");
    }

    const { data, error } = await supabase
      .from("portfolios")
      .select("*")
      .eq("status", "published")
      .order("posted_at", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data) {
      return readLocalStore().portfolios.filter((p) => p.status === "published");
    }

    if (data.length === 0) {
      const seeded = await seedRealPortfoliosToSupabase();
      if (seeded && seeded.length > 0) {
        return seeded.filter((p) => p.status === "published");
      }
      return readLocalStore().portfolios.filter((p) => p.status === "published");
    }

    return data.map((row) =>
      normalizePortfolioRow(row as Record<string, unknown>)
    );
  } catch {
    return readLocalStore().portfolios.filter((p) => p.status === "published");
  }
}

export async function fetchAllPortfoliosAdmin(): Promise<Portfolio[]> {
  if (!isSupabaseConfigured()) {
    return (await readStoreAsync()).portfolios;
  }

  try {
    const supabase = await createAdminSupabaseClient();
    if (!supabase) return readLocalStore().portfolios;

    const { data, error } = await supabase
      .from("portfolios")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return readLocalStore().portfolios;
    }

    if (data.length === 0) {
      const seeded = await seedRealPortfoliosToSupabase();
      if (seeded && seeded.length > 0) return seeded;
      return readLocalStore().portfolios;
    }

    return data.map((row) =>
      normalizePortfolioRow(row as Record<string, unknown>)
    );
  } catch {
    return readLocalStore().portfolios;
  }
}

export async function fetchPortfolioBySlugOrId(
  slugOrId: string
): Promise<Portfolio | null> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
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
        readLocalStore().portfolios.find(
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
      readLocalStore().portfolios.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) || null
    );
  } catch {
    return (
      readLocalStore().portfolios.find(
        (p) => p.slug === slugOrId || p.id === slugOrId
      ) || null
    );
  }
}

export async function fetchSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) {
    return (await readStoreAsync()).settings;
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
    return (await readStoreAsync()).testimonials;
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

export async function fetchAllOrdersAdmin(): Promise<ClientOrder[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return [...store.orders].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("client_orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return [];
    }

    return data as ClientOrder[];
  } catch {
    return [];
  }
}

export async function fetchAllMembersAdmin(): Promise<MemberPublic[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return [...store.members]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .map(toPublicMember);
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("members")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return (data as MemberAccount[]).map(toPublicMember);
  } catch {
    return [];
  }
}

export async function fetchMemberOrders(
  memberId: string
): Promise<ClientOrder[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return store.orders
      .filter((o) => o.member_id === memberId)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("client_orders")
      .select("*")
      .eq("member_id", memberId)
      .order("created_at", { ascending: false });
    return (data as ClientOrder[]) || [];
  } catch {
    return [];
  }
}

export async function fetchMemberPointTransactions(
  memberId: string
): Promise<PointTransaction[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return store.pointTransactions
      .filter((t) => t.member_id === memberId)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("point_transactions")
      .select("*")
      .eq("member_id", memberId)
      .order("created_at", { ascending: false });
    return (data as PointTransaction[]) || [];
  } catch {
    return [];
  }
}

export async function fetchMemberShowcases(
  memberId?: string
): Promise<MemberShowcasePost[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    const list = memberId
      ? store.memberShowcases.filter((s) => s.member_id === memberId)
      : store.memberShowcases;
    const memberMap = new Map(store.members.map((m) => [m.id, m]));
    const commentCountMap = new Map<string, number>();
    for (const c of store.memberShowcaseComments || []) {
      commentCountMap.set(
        c.showcase_id,
        (commentCountMap.get(c.showcase_id) || 0) + 1
      );
    }
    return [...list]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .map((post) => {
        const fresh = memberMap.get(post.member_id);
        return {
          ...post,
          member_name: fresh ? fresh.full_name : post.member_name,
          member_handle: fresh
            ? fresh.instagram_username || post.member_handle
            : post.member_handle,
          member_avatar: fresh
            ? fresh.avatar_url ?? post.member_avatar ?? null
            : post.member_avatar ?? null,
          comments_count: commentCountMap.get(post.id) || 0,
        };
      });
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    let query = supabase
      .from("member_showcases")
      .select("*")
      .order("created_at", { ascending: false });
    if (memberId) {
      query = query.eq("member_id", memberId);
    }
    const { data } = await query;
    return (data as MemberShowcasePost[]) || [];
  } catch {
    return [];
  }
}

export async function fetchMemberShowcaseComments(
  showcaseId?: string
): Promise<MemberShowcaseComment[]> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    const list = showcaseId
      ? store.memberShowcaseComments.filter((c) => c.showcase_id === showcaseId)
      : store.memberShowcaseComments;
    return [...list].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    let query = supabase
      .from("member_showcase_comments")
      .select("*")
      .order("created_at", { ascending: true });
    if (showcaseId) {
      query = query.eq("showcase_id", showcaseId);
    }
    const { data } = await query;
    return (data as MemberShowcaseComment[]) || [];
  } catch {
    return [];
  }
}

export async function fetchAllPointTransactionsAdmin(): Promise<
  PointTransaction[]
> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return [...store.pointTransactions].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return [];
    const { data } = await supabase
      .from("point_transactions")
      .select("*")
      .order("created_at", { ascending: false });
    return (data as PointTransaction[]) || [];
  } catch {
    return [];
  }
}

export async function fetchMemberLeaderboard(
  currentMemberId?: string
): Promise<MemberLeaderboardData> {
  let members: MemberPublic[] = [];
  let orders: ClientOrder[] = [];
  let showcases: MemberShowcasePost[] = [];

  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    members = store.members.map(toPublicMember);
    orders = store.orders;
    showcases = store.memberShowcases;
  } else {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const [{ data: memData }, { data: ordData }, { data: showData }] =
          await Promise.all([
            supabase.from("members").select("*"),
            supabase.from("client_orders").select("member_id, status"),
            supabase.from("member_showcases").select("id, member_id"),
          ]);
        members = ((memData as MemberAccount[]) || []).map(toPublicMember);
        orders = (ordData as ClientOrder[]) || [];
        showcases = (showData as MemberShowcasePost[]) || [];
      }
    } catch {
      members = [];
      orders = [];
      showcases = [];
    }
  }

  // Count total active orders (excluding cancelled) & completed orders per member
  const orderStats = new Map<string, { total: number; completed: number }>();
  for (const ord of orders) {
    if (!ord.member_id || ord.status === "dibatalkan") continue;
    const prev = orderStats.get(ord.member_id) || { total: 0, completed: 0 };
    prev.total += 1;
    if (ord.status === "selesai") {
      prev.completed += 1;
    }
    orderStats.set(ord.member_id, prev);
  }

  const showcaseCountByMember = new Map<string, number>();
  for (const s of showcases) {
    if (!s.member_id) continue;
    showcaseCountByMember.set(
      s.member_id,
      (showcaseCountByMember.get(s.member_id) || 0) + 1
    );
  }

  // Rank primarily by frequency of orders ("member tersering"), then completed orders, then lifetime points, then join date
  const ranked: MemberLeaderboardEntry[] = members
    .map((m) => {
      const stats = orderStats.get(m.id) || { total: 0, completed: 0 };
      const tier = getMemberTier(m.lifetime_points || 0);
      return {
        rank: 0,
        member_id: m.id,
        member_code: m.member_code,
        full_name: m.full_name,
        instagram_username: m.instagram_username,
        bio: m.bio || null,
        avatar_url: m.avatar_url || null,
        total_orders: stats.total,
        completed_orders: stats.completed,
        lifetime_points: m.lifetime_points || 0,
        portfolio_uploads_count: showcaseCountByMember.get(m.id) || 0,
        tier_id: tier.id,
        is_current_member: currentMemberId ? m.id === currentMemberId : false,
        _joinedMs: new Date(m.created_at).getTime() || 0,
      };
    })
    .sort((a, b) => {
      if (b.total_orders !== a.total_orders) return b.total_orders - a.total_orders;
      if (b.completed_orders !== a.completed_orders)
        return b.completed_orders - a.completed_orders;
      if (b.lifetime_points !== a.lifetime_points)
        return b.lifetime_points - a.lifetime_points;
      return a._joinedMs - b._joinedMs;
    })
    .map((entry, idx) => {
      const { _joinedMs: _ignored, ...clean } = entry;
      void _ignored;
      return {
        ...clean,
        rank: idx + 1,
      };
    });

  const currentIdx = currentMemberId
    ? ranked.findIndex((r) => r.member_id === currentMemberId)
    : -1;
  const currentRank = currentIdx >= 0 ? ranked[currentIdx] : null;
  const nextAbove = currentIdx > 0 ? ranked[currentIdx - 1] : null;

  return {
    leaderboard: ranked.slice(0, 15),
    currentRank,
    nextAbove,
    totalMembers: ranked.length,
  };
}

function getFriendlyPageLabel(pagePath: string): string {
  if (pagePath === "/") return "Beranda (Home)";
  if (pagePath === "/member-area") return "Member Area";
  if (pagePath === "/member") return "Dashboard Member";
  if (pagePath === "/login") return "Halaman Masuk";
  if (pagePath === "/register") return "Halaman Daftar";
  if (pagePath.startsWith("/portfolio/")) {
    const slug = pagePath.replace("/portfolio/", "").replace(/-/g, " ");
    return `Portfolio · ${slug.slice(0, 32)}`;
  }
  return pagePath;
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function summarizeVisits(visits: SiteVisitEvent[]): VisitorAnalyticsSummary {
  const now = new Date();
  const todayKey = toLocalDateKey(now);

  const dayBuckets: { date: string; label: string; visits: number }[] = [];
  const dayMap = new Map<string, number>();
  const dayFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  });

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = toLocalDateKey(d);
    dayBuckets.push({
      date: key,
      label: i === 0 ? "Hari ini" : dayFormatter.format(d),
      visits: 0,
    });
    dayMap.set(key, 0);
  }

  const uniqueSet = new Set<string>();
  const pageCounts = new Map<string, number>();
  const deviceSplit = { mobile: 0, tablet: 0, desktop: 0 };
  let todayVisits = 0;

  for (const v of visits) {
    if (v.visitor_id) uniqueSet.add(v.visitor_id);

    const p = v.path || "/";
    pageCounts.set(p, (pageCounts.get(p) || 0) + 1);

    if (v.device === "mobile") deviceSplit.mobile += 1;
    else if (v.device === "tablet") deviceSplit.tablet += 1;
    else deviceSplit.desktop += 1;

    const dt = new Date(v.created_at);
    if (!Number.isNaN(dt.getTime())) {
      const key = toLocalDateKey(dt);
      if (key === todayKey) todayVisits += 1;
      if (dayMap.has(key)) {
        dayMap.set(key, (dayMap.get(key) || 0) + 1);
      }
    }
  }

  let last7DaysVisits = 0;
  for (const b of dayBuckets) {
    const count = dayMap.get(b.date) || 0;
    b.visits = count;
    last7DaysVisits += count;
  }

  const topPages = Array.from(pageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([pagePath, count]) => ({
      path: pagePath,
      label: getFriendlyPageLabel(pagePath),
      visits: count,
    }));

  return {
    totalVisits: visits.length,
    uniqueVisitors: uniqueSet.size,
    todayVisits,
    last7DaysVisits,
    last7DaysChart: dayBuckets,
    topPages,
    deviceSplit,
  };
}

export async function fetchVisitorAnalytics(): Promise<VisitorAnalyticsSummary> {
  if (!isSupabaseConfigured()) {
    const store = await readStoreAsync();
    return summarizeVisits(store.visits || []);
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return summarizeVisits([]);
    const { data, error } = await supabase
      .from("site_visits")
      .select("id, path, visitor_id, device, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error || !data) return summarizeVisits([]);
    return summarizeVisits(data as SiteVisitEvent[]);
  } catch {
    return summarizeVisits([]);
  }
}
