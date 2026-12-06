import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getStorageBackendMode,
  readStoreAsync,
  writeStoreAsync,
} from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Portfolio } from "@/types/database";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as Partial<Portfolio>;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase tidak tersedia." },
        { status: 500 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (body.title !== undefined) updatePayload.title = body.title.trim();
    if (body.category !== undefined) updatePayload.category = body.category;
    if (body.media_type !== undefined)
      updatePayload.media_type =
        body.media_type === "instastory" ? "instastory" : "feed";
    if (body.design_concept !== undefined)
      updatePayload.design_concept = body.design_concept?.trim() || null;
    if (body.caption !== undefined) updatePayload.caption = body.caption.trim();
    if (body.instagram_url !== undefined)
      updatePayload.instagram_url = body.instagram_url?.trim() || null;
    if (body.status !== undefined) updatePayload.status = body.status;
    if (body.is_featured_hero !== undefined)
      updatePayload.is_featured_hero = body.is_featured_hero;
    if (body.is_featured_autoplay !== undefined)
      updatePayload.is_featured_autoplay = body.is_featured_autoplay;
    if (Array.isArray(body.slides) && body.slides.length > 0) {
      updatePayload.slides = body.slides;
      updatePayload.cover_image = body.slides[0];
      updatePayload.slide_count = body.slides.length;
    }

    let { data, error } = await supabase
      .from("portfolios")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (error && /is_featured_autoplay/i.test(error.message)) {
      delete updatePayload.is_featured_autoplay;
      const retry = await supabase
        .from("portfolios")
        .update(updatePayload)
        .eq("id", id)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Gagal memperbarui portfolio." },
        { status: 500 }
      );
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath(`/portfolio/${data.slug}`);
    return NextResponse.json(data);
  }

  // Persistent store update (Upstash Redis on Vercel when configured, or local disk)
  const store = await readStoreAsync();
  const idx = store.portfolios.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json(
      { error: "Portfolio tidak ditemukan." },
      { status: 404 }
    );
  }

  const existing = store.portfolios[idx];
  const nextSlides =
    Array.isArray(body.slides) && body.slides.length > 0
      ? body.slides
      : existing.slides;

  const updated: Portfolio = {
    ...existing,
    title: body.title !== undefined ? body.title.trim() : existing.title,
    category: body.category ?? existing.category,
    media_type:
      body.media_type !== undefined
        ? body.media_type === "instastory"
          ? "instastory"
          : "feed"
        : existing.media_type || "feed",
    design_concept:
      body.design_concept !== undefined
        ? body.design_concept?.trim() || null
        : existing.design_concept ?? null,
    caption: body.caption !== undefined ? body.caption.trim() : existing.caption,
    instagram_url:
      body.instagram_url !== undefined
        ? body.instagram_url?.trim() || null
        : existing.instagram_url,
    status: body.status ?? existing.status,
    is_featured_hero:
      body.is_featured_hero !== undefined
        ? body.is_featured_hero
        : existing.is_featured_hero,
    is_featured_autoplay:
      body.is_featured_autoplay !== undefined
        ? body.is_featured_autoplay
        : existing.is_featured_autoplay,
    slides: nextSlides,
    cover_image: nextSlides[0],
    slide_count: nextSlides.length,
    updated_at: new Date().toISOString(),
  };

  // Multi-Hero: izinkan lebih dari 1 portfolio tampil di Hero Home!
  const nextPortfolios = store.portfolios.map((p) =>
    p.id === id ? updated : p
  );

  await writeStoreAsync({ ...store, portfolios: nextPortfolios });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/portfolio/${updated.slug}`);
  return NextResponse.json({
    ...updated,
    _storage: getStorageBackendMode(),
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase tidak tersedia." },
        { status: 500 }
      );
    }

    const { error } = await supabase.from("portfolios").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ ok: true });
  }

  const store = await readStoreAsync();
  const nextPortfolios = store.portfolios.filter((p) => p.id !== id);
  await writeStoreAsync({ ...store, portfolios: nextPortfolios });
  revalidatePath("/");
  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}
