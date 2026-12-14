import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let action: "like" | "unlike" = "like";

  try {
    const body = (await req.json()) as { action?: string };
    if (body.action === "unlike") action = "unlike";
  } catch {
    // default to like
  }

  const delta = action === "like" ? 1 : -1;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase tidak tersedia." },
        { status: 500 }
      );
    }

    const { data: current } = await supabase
      .from("portfolios")
      .select("likes_count, slug")
      .eq("id", id)
      .maybeSingle();

    const nextCount = Math.max(0, (Number(current?.likes_count) || 0) + delta);
    const { error } = await supabase
      .from("portfolios")
      .update({ likes_count: nextCount })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidatePath("/");
    if (current?.slug) revalidatePath(`/portfolio/${current.slug}`);
    return NextResponse.json({ likes_count: nextCount });
  }

  // Local persistent store
  const store = await readStoreAsync();
  const idx = store.portfolios.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json(
      { error: "Portfolio tidak ditemukan." },
      { status: 404 }
    );
  }

  const target = store.portfolios[idx];
  const nextCount = Math.max(0, (target.likes_count || 0) + delta);
  const nextPortfolios = store.portfolios.map((p) =>
    p.id === id ? { ...p, likes_count: nextCount } : p
  );

  await writeStoreAsync({ ...store, portfolios: nextPortfolios });
  revalidatePath("/");
  revalidatePath(`/portfolio/${target.slug}`);
  return NextResponse.json({ likes_count: nextCount });
}
