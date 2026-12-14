import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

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
    const supabase = await createAdminSupabaseClient();
    const { error } = await supabase!
      .from("testimonials")
      .delete()
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json({ ok: true });
  }

  const store = await readStoreAsync();
  await writeStoreAsync({
    ...store,
    testimonials: store.testimonials.filter((t) => t.id !== id),
  });
  revalidatePath("/");
  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}
