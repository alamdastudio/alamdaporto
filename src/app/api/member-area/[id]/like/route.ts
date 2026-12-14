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
    // default like
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }
    const { data: existing } = await supabase
      .from("member_showcases")
      .select("likes_count")
      .eq("id", id)
      .maybeSingle();
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const nextLikes = Math.max(
      0,
      (Number(existing.likes_count) || 0) + (action === "like" ? 1 : -1)
    );
    await supabase
      .from("member_showcases")
      .update({ likes_count: nextLikes })
      .eq("id", id);
    revalidatePath("/member-area");
    return NextResponse.json({ likes_count: nextLikes });
  }

  const store = await readStoreAsync();
  const target = store.memberShowcases.find((s) => s.id === id);
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const nextLikes = Math.max(
    0,
    (target.likes_count || 0) + (action === "like" ? 1 : -1)
  );
  await writeStoreAsync({
    ...store,
    memberShowcases: store.memberShowcases.map((s) =>
      s.id === id ? { ...s, likes_count: nextLikes } : s
    ),
  });
  revalidatePath("/member-area");
  return NextResponse.json({ likes_count: nextLikes });
}
