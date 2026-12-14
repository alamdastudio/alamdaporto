import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PortfolioComment } from "@/types/database";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json([]);
    const { data, error } = await supabase
      .from("portfolio_comments")
      .select("*")
      .eq("portfolio_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json([], { status: 200 });
    }
    return NextResponse.json(data || []);
  }

  const store = await readStoreAsync();
  const list = store.comments
    .filter((c) => c.portfolio_id === id)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  return NextResponse.json(list);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const body = (await req.json()) as {
      author_name?: string;
      content?: string;
    };
    const authorName = (body.author_name || "").trim().slice(0, 60);
    const content = (body.content || "").trim().slice(0, 500);

    if (!authorName || !content) {
      return NextResponse.json(
        { error: "Nama dan komentar wajib diisi." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase tidak tersedia." },
          { status: 500 }
        );
      }

      const { data, error } = await supabase
        .from("portfolio_comments")
        .insert({
          portfolio_id: id,
          author_name: authorName,
          content,
        })
        .select()
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Gagal mengirim komentar." },
          { status: 500 }
        );
      }

      revalidatePath("/");
      return NextResponse.json(data, { status: 201 });
    }

    const store = await readStoreAsync();
    const target = store.portfolios.find((p) => p.id === id);
    if (!target) {
      return NextResponse.json(
        { error: "Portfolio tidak ditemukan." },
        { status: 404 }
      );
    }

    const created: PortfolioComment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      portfolio_id: id,
      author_name: authorName,
      content,
      created_at: new Date().toISOString(),
    };

    await writeStoreAsync({
      ...store,
      comments: [created, ...store.comments],
    });

    revalidatePath("/");
    revalidatePath(`/portfolio/${target.slug}`);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim komentar." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const commentId = searchParams.get("commentId");
  if (!commentId) {
    return NextResponse.json(
      { error: "commentId wajib diisi." },
      { status: 400 }
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    await supabase
      ?.from("portfolio_comments")
      .delete()
      .eq("id", commentId)
      .eq("portfolio_id", id);
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  }

  const store = await readStoreAsync();
  await writeStoreAsync({
    ...store,
    comments: store.comments.filter((c) => c.id !== commentId),
  });
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
