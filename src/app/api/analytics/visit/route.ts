import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { fetchVisitorAnalytics } from "@/lib/data";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SiteVisitEvent, VisitDeviceType } from "@/types/database";

export const dynamic = "force-dynamic";

const MAX_LOCAL_VISITS = 5000;
const DEDUP_WINDOW_MS = 30_000;

export async function GET() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await fetchVisitorAnalytics();
  return NextResponse.json(summary, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      path?: string;
      visitor_id?: string;
      device?: VisitDeviceType;
    };

    const rawPath = String(body.path || "/").trim().slice(0, 180);
    const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

    // Never track admin or API routes
    if (cleanPath.startsWith("/admin") || cleanPath.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const visitorId =
      String(body.visitor_id || "")
        .trim()
        .slice(0, 80) || `anon-${Date.now()}`;
    const device: VisitDeviceType =
      body.device === "mobile" || body.device === "tablet"
        ? body.device
        : "desktop";
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ ok: false }, { status: 500 });
      }
      await supabase.from("site_visits").insert({
        path: cleanPath,
        visitor_id: visitorId,
        device,
      });
      return NextResponse.json({ ok: true });
    }

    const store = await readStoreAsync();
    const existingVisits = store.visits || [];
    const nowMs = Date.now();

    // Prevent double-counting rapid reloads from same browser on same page within 30s
    const isDuplicate = existingVisits.some(
      (v) =>
        v.visitor_id === visitorId &&
        v.path === cleanPath &&
        nowMs - new Date(v.created_at).getTime() < DEDUP_WINDOW_MS
    );
    if (isDuplicate) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }

    const event: SiteVisitEvent = {
      id: `vst-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      path: cleanPath,
      visitor_id: visitorId,
      device,
      created_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      visits: [event, ...existingVisits].slice(0, MAX_LOCAL_VISITS),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
