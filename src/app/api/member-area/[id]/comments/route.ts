import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import { fetchMemberShowcaseComments } from "@/lib/data";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MemberShowcaseComment } from "@/types/database";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const comments = await fetchMemberShowcaseComments(id);
  return NextResponse.json(comments);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: showcaseId } = await context.params;

  try {
    const body = (await req.json()) as {
      author_name?: string;
      content?: string;
    };

    const content = (body.content || "").trim().slice(0, 500);
    if (!content) {
      return NextResponse.json(
        { error: "Isi komentar tidak boleh kosong." },
        { status: 400 }
      );
    }

    const member = await getMemberSession();
    const authorName = member
      ? member.full_name
      : (body.author_name || "").trim().slice(0, 80);

    if (!authorName) {
      return NextResponse.json(
        { error: "Nama wajib diisi untuk menulis komentar." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data, error } = await supabase
        .from("member_showcase_comments")
        .insert({
          showcase_id: showcaseId,
          member_id: member?.id || null,
          author_name: authorName,
          author_handle: member?.instagram_username || null,
          author_avatar: member?.avatar_url || null,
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

      revalidatePath("/member-area");
      return NextResponse.json(data as MemberShowcaseComment, { status: 201 });
    }

    const store = await readStoreAsync();
    const postExists = store.memberShowcases.some((s) => s.id === showcaseId);
    if (!postExists) {
      return NextResponse.json(
        { error: "Postingan tidak ditemukan." },
        { status: 404 }
      );
    }

    const created: MemberShowcaseComment = {
      id: `msc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      showcase_id: showcaseId,
      member_id: member?.id || null,
      author_name: authorName,
      author_handle: member?.instagram_username || null,
      author_avatar: member?.avatar_url || null,
      content,
      created_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      memberShowcaseComments: [...store.memberShowcaseComments, created],
    });

    revalidatePath("/member-area");
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengirim komentar." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: showcaseId } = await context.params;
  const commentId = new URL(req.url).searchParams.get("commentId");
  if (!commentId) {
    return NextResponse.json({ error: "commentId wajib diisi." }, { status: 400 });
  }

  const [member, admin] = await Promise.all([
    getMemberSession(),
    getAdminSession(),
  ]);

  if (!member && !admin.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database tidak tersedia." },
        { status: 500 }
      );
    }

    const { data: existing } = await supabase
      .from("member_showcase_comments")
      .select("id, member_id")
      .eq("id", commentId)
      .eq("showcase_id", showcaseId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Komentar tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!admin.isAdmin && existing.member_id !== member?.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await supabase
      .from("member_showcase_comments")
      .delete()
      .eq("id", commentId);
    revalidatePath("/member-area");
    return NextResponse.json({ ok: true });
  }

  const store = await readStoreAsync();
  const target = store.memberShowcaseComments.find(
    (c) => c.id === commentId && c.showcase_id === showcaseId
  );
  if (!target) {
    return NextResponse.json(
      { error: "Komentar tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!admin.isAdmin && target.member_id !== member?.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await writeStoreAsync({
    ...store,
    memberShowcaseComments: store.memberShowcaseComments.filter(
      (c) => c.id !== commentId
    ),
  });

  revalidatePath("/member-area");
  return NextResponse.json({ ok: true });
}
