import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SiteSettings } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET() {
  let payload: SiteSettings;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data } = (await supabase
      ?.from("settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()) || { data: null };
    payload =
      (data as SiteSettings | null) || (await readStoreAsync()).settings;
  } else {
    payload = (await readStoreAsync()).settings;
  }
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}

export async function PUT(req: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SiteSettings>;

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase tidak tersedia." },
          { status: 500 }
        );
      }

      const { data, error } = await supabase
        .from("settings")
        .upsert({ ...body, id: 1 })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      revalidatePath("/", "layout");
      revalidatePath("/");
      revalidatePath("/member-area");
      revalidatePath("/member");
      revalidatePath("/login");
      revalidatePath("/register");
      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      return NextResponse.json(data);
    }

    const store = await readStoreAsync();
    const nextSettings: SiteSettings = {
      ...store.settings,
      ...body,
      id: 1,
      updated_at: new Date().toISOString(),
    };
    await writeStoreAsync({ ...store, settings: nextSettings });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/member-area");
    revalidatePath("/member");
    revalidatePath("/login");
    revalidatePath("/register");
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return NextResponse.json(nextSettings);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan pengaturan.",
      },
      { status: 500 }
    );
  }
}
