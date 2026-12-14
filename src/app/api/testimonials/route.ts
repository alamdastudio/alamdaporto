import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { Testimonial } from "@/types/database";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<Testimonial>;
    const payload = {
      client_name: (body.client_name || "").trim(),
      client_handle: body.client_handle?.trim() || null,
      role_or_category: body.role_or_category?.trim() || "Client ALAMDA CREACTIVE STUDIO",
      content: (body.content || "").trim(),
      chat_reply: body.chat_reply?.trim() || null,
      chat_time:
        body.chat_time ||
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      rating: body.rating || 5,
    };

    if (!payload.client_name || !payload.content) {
      return NextResponse.json(
        { error: "Nama client dan isi testimoni wajib diisi." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
      const { data, error } = await supabase!
        .from("testimonials")
        .insert(payload)
        .select()
        .single();
      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Gagal menambah testimoni." },
          { status: 500 }
        );
      }
      revalidatePath("/");
      revalidatePath("/admin");
      return NextResponse.json(data, { status: 201 });
    }

    const store = await readStoreAsync();
    const created: Testimonial = {
      id: `testi-${Date.now()}`,
      ...payload,
      created_at: new Date().toISOString(),
    };
    await writeStoreAsync({
      ...store,
      testimonials: [created, ...store.testimonials],
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menambah testimoni.",
      },
      { status: 500 }
    );
  }
}
