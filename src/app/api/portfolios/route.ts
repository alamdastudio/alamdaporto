import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readLocalStore, writeLocalStore } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  Portfolio,
  PortfolioCategory,
  PortfolioMediaType,
  PortfolioStatus,
} from "@/types/database";
import { slugify } from "@/lib/utils";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeAll = searchParams.get("all") === "1";

  if (includeAll) {
    const session = await getAdminSession();
    if (!session.isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json([]);

    let query = supabase
      .from("portfolios")
      .select("*")
      .order("posted_at", { ascending: false })
      .order("created_at", { ascending: false });

    if (!includeAll) {
      query = query.eq("status", "published");
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data || []);
  }

  const store = readLocalStore();
  const list = includeAll
    ? store.portfolios
    : store.portfolios.filter((p) => p.status === "published");
  return NextResponse.json(list);
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json(
      { error: "Hanya Admin yang dapat mengunggah portfolio." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Partial<Portfolio>;
    const title = (body.title || "").trim();
    const slides = Array.isArray(body.slides)
      ? body.slides.filter((s): s is string => typeof s === "string" && s.length > 0)
      : [];

    if (!title) {
      return NextResponse.json(
        { error: "Judul portfolio wajib diisi." },
        { status: 400 }
      );
    }
    if (slides.length === 0) {
      return NextResponse.json(
        { error: "Upload minimal 1 foto slide terlebih dahulu." },
        { status: 400 }
      );
    }

    const category = (body.category || "Pendakian Gunung") as PortfolioCategory;
    const mediaType: PortfolioMediaType =
      body.media_type === "instastory" ? "instastory" : "feed";
    const designConcept = (body.design_concept || "").trim() || null;
    const status = (body.status || "published") as PortfolioStatus;
    const isFeaturedHero = Boolean(body.is_featured_hero);
    const slug = body.slug || slugify(title);
    const postedAt = body.posted_at || new Date().toISOString().split("T")[0];

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Koneksi Supabase gagal." },
          { status: 500 }
        );
      }

      const { data, error } = await supabase
        .from("portfolios")
        .insert({
          title,
          slug,
          category,
          media_type: mediaType,
          design_concept: designConcept,
          caption: (body.caption || "").trim(),
          cover_image: slides[0],
          slides,
          slide_count: slides.length,
          instagram_url: body.instagram_url?.trim() || null,
          status,
          is_featured_hero: isFeaturedHero,
          posted_at: postedAt,
        })
        .select()
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Gagal menyimpan portfolio." },
          { status: 500 }
        );
      }

      revalidatePath("/");
      revalidatePath("/admin");
      return NextResponse.json(data, { status: 201 });
    }

    // Local persistent JSON store (mendukung lebih dari 1 contoh Hero!)
    const store = readLocalStore();
    const newItem: Portfolio = {
      id: `pf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      slug,
      category,
      media_type: mediaType,
      design_concept: designConcept,
      caption: (body.caption || "").trim(),
      cover_image: slides[0],
      slides,
      slide_count: slides.length,
      instagram_url: body.instagram_url?.trim() || null,
      status,
      is_featured_hero: isFeaturedHero,
      posted_at: postedAt,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    writeLocalStore({
      ...store,
      portfolios: [newItem, ...store.portfolios],
    });

    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json(newItem, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal memproses portfolio baru.",
      },
      { status: 500 }
    );
  }
}
