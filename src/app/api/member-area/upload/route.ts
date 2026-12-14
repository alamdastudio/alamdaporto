import { NextResponse } from "next/server";
import { getMemberSession } from "@/lib/member-auth";
import {
  isRedisStoreConfigured,
  readStoreAsync,
  saveUploadedFileLocally,
  saveUploadedFileToRedis,
} from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

const MAX_SLIDE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: Request) {
  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json(
      { error: "Silakan login sebagai Member terlebih dahulu." },
      { status: 401 }
    );
  }

  let hasOrder = false;
  if (isSupabaseConfigured()) {
    const supabase = await createAdminSupabaseClient();
    if (supabase) {
      const { count } = await supabase
        .from("client_orders")
        .select("id", { count: "exact", head: true })
        .eq("member_id", member.id)
        .neq("status", "dibatalkan");
      hasOrder = (count || 0) > 0;
    }
  } else {
    const store = await readStoreAsync();
    hasOrder = store.orders.some(
      (o) => o.member_id === member.id && o.status !== "dibatalkan"
    );
  }

  if (!hasOrder) {
    return NextResponse.json(
      {
        error:
          "Fitur upload hasil desain di Member Area khusus untuk Member yang sudah pernah order di ALAMDA CREACTIVE STUDIO.",
      },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const slideIndex = String(formData.get("index") || Date.now());

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar slide tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Format file harus berupa gambar (JPG, PNG, atau WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SLIDE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran per slide maksimal 8 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/jpeg"
        ? "jpg"
        : file.type === "image/avif"
        ? "avif"
        : "webp";

    const safeMemberKey = member.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 28);
    const filename = `member-area-${safeMemberKey}-${slideIndex}-${Date.now()}.${ext}`;

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Koneksi Supabase gagal." },
          { status: 500 }
        );
      }
      const filePath = `member-area/${filename}`;
      const { error: uploadError } = await supabase.storage
        .from("portfolio-images")
        .upload(filePath, buffer, {
          contentType: file.type || "image/webp",
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: `Gagal upload gambar: ${uploadError.message}` },
          { status: 500 }
        );
      }

      const { data: urlData } = supabase.storage
        .from("portfolio-images")
        .getPublicUrl(filePath);
      return NextResponse.json({ ok: true, url: urlData.publicUrl });
    }

    const url = isRedisStoreConfigured()
      ? await saveUploadedFileToRedis(
          "member-area",
          filename,
          buffer,
          file.type || "image/webp"
        )
      : saveUploadedFileLocally("member-area", filename, buffer);
    return NextResponse.json({ ok: true, url });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengupload gambar slide.",
      },
      { status: 500 }
    );
  }
}
