import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  getBlobReadWriteToken,
  isRedisStoreConfigured,
  saveUploadedFileLocally,
  saveUploadedFileToRedis,
} from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan login sebagai Admin terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "portfolio");
    const slideIndex = String(formData.get("index") || Date.now());

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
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
        : "webp";
    const filename = `slide-${slideIndex}-${Date.now()}.${ext}`;

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Koneksi Supabase gagal." },
          { status: 500 }
        );
      }

      const safeFolder =
        folder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "portfolio";
      const filePath = `${safeFolder}/${filename}`;

      let { error: uploadError } = await supabase.storage
        .from("portfolio-images")
        .upload(filePath, buffer, {
          contentType: file.type || "image/webp",
          upsert: true,
        });

      // Auto-create public bucket if missing on a fresh Supabase project
      if (uploadError && /bucket not found/i.test(uploadError.message)) {
        await supabase.storage.createBucket("portfolio-images", {
          public: true,
          fileSizeLimit: 10485760,
          allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
        });
        const retry = await supabase.storage
          .from("portfolio-images")
          .upload(filePath, buffer, {
            contentType: file.type || "image/webp",
            upsert: true,
          });
        uploadError = retry.error;
      }

      if (uploadError) {
        return NextResponse.json(
          { error: `Gagal upload ke Supabase Storage: ${uploadError.message}` },
          { status: 500 }
        );
      }

      const { data: urlData } = supabase.storage
        .from("portfolio-images")
        .getPublicUrl(filePath);

      return NextResponse.json({ url: urlData.publicUrl });
    }

    // Vercel Blob REST upload (auto-detects BLOB_READ_WRITE_TOKEN or *_BLOB_READ_WRITE_TOKEN)
    const blobToken = getBlobReadWriteToken();
    if (blobToken) {
      const safeFolder =
        folder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "portfolio";
      const blobRes = await fetch(
        `https://blob.vercel-storage.com/portfolio/${safeFolder}/${filename}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${blobToken}`,
            "x-content-type": file.type || "image/webp",
            "x-add-random-suffix": "1",
          },
          body: buffer,
        }
      );
      if (blobRes.ok) {
        const blobJson = (await blobRes.json()) as { url?: string };
        if (blobJson.url) {
          return NextResponse.json({ url: blobJson.url });
        }
      }
    }

    // When Upstash Redis / Vercel KV is configured, store each image in its own dedicated Redis key
    // so main store JSON stays lightweight (<50KB) and never hits Upstash's 1MB single-key limit!
    if (isRedisStoreConfigured()) {
      const url = await saveUploadedFileToRedis(
        folder,
        filename,
        buffer,
        file.type || "image/webp"
      );
      return NextResponse.json({ url });
    }

    // Local server storage (persisted on disk)
    const url = saveUploadedFileLocally(folder, filename, buffer);
    return NextResponse.json({ url });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengupload gambar.",
      },
      { status: 500 }
    );
  }
}
