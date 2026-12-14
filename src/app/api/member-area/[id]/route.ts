import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const [member, admin] = await Promise.all([
    getMemberSession(),
    getAdminSession(),
  ]);

  if (!member && !admin.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Database tidak tersedia." },
        { status: 500 }
      );
    }

    const { data: existing } = await supabase
      .from("member_showcases")
      .select("id, member_id")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Postingan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!admin.isAdmin && existing.member_id !== member?.id) {
      return NextResponse.json(
        { error: "Kamu hanya bisa menghapus karya milikmu sendiri." },
        { status: 403 }
      );
    }

    await supabase.from("member_showcases").delete().eq("id", id);
    revalidatePath("/member-area");
    revalidatePath("/member");
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return NextResponse.json({ ok: true });
  }

  const store = await readStoreAsync();
  const target = store.memberShowcases.find((s) => s.id === id);
  if (!target) {
    return NextResponse.json(
      { error: "Postingan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!admin.isAdmin && target.member_id !== member?.id) {
    return NextResponse.json(
      { error: "Kamu hanya bisa menghapus karya milikmu sendiri." },
      { status: 403 }
    );
  }

  await writeStoreAsync({
    ...store,
    memberShowcases: store.memberShowcases.filter((s) => s.id !== id),
  });

  revalidatePath("/member-area");
  revalidatePath("/member");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  return NextResponse.json({ ok: true });
}
