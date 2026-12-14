import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMemberSession, toPublicMember } from "@/lib/member-auth";
import {
  isRedisStoreConfigured,
  readStoreAsync,
  saveUploadedFileLocally,
  saveUploadedFileToRedis,
  writeStoreAsync,
} from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { MemberAccount } from "@/types/database";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const sessionMember = await getMemberSession();
  if (!sessionMember) {
    return NextResponse.json(
      { error: "Silakan login sebagai Member terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File foto profil tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Format file harus berupa gambar (JPG, PNG, atau WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto profil maksimal 5 MB." },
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

    const safeMemberKey = sessionMember.id
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .slice(0, 36);
    const filename = `avatar-${safeMemberKey}-${Date.now()}.${ext}`;
    const nowIso = new Date().toISOString();

    let avatarUrl: string;

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Koneksi Supabase gagal." },
          { status: 500 }
        );
      }

      const filePath = `member-avatars/${filename}`;
      const { error: uploadError } = await supabase.storage
        .from("portfolio-images")
        .upload(filePath, buffer, {
          contentType: file.type || "image/webp",
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: `Gagal upload foto profil: ${uploadError.message}` },
          { status: 500 }
        );
      }

      const { data: urlData } = supabase.storage
        .from("portfolio-images")
        .getPublicUrl(filePath);
      avatarUrl = urlData.publicUrl;

      const { data: updated, error } = await supabase
        .from("members")
        .update({ avatar_url: avatarUrl, updated_at: nowIso })
        .eq("id", sessionMember.id)
        .select()
        .single();

      if (error || !updated) {
        return NextResponse.json(
          { error: error?.message || "Gagal menyimpan foto profil." },
          { status: 500 }
        );
      }

      revalidatePath("/member");
      revalidatePath("/");
      revalidatePath("/admin/orders");
      return NextResponse.json({
        ok: true,
        url: avatarUrl,
        member: toPublicMember(updated as MemberAccount),
      });
    }

    avatarUrl = isRedisStoreConfigured()
      ? await saveUploadedFileToRedis(
          "member-avatars",
          filename,
          buffer,
          file.type || "image/webp"
        )
      : saveUploadedFileLocally("member-avatars", filename, buffer);
    const store = await readStoreAsync();
    const target = store.members.find((m) => m.id === sessionMember.id);
    if (!target) {
      return NextResponse.json(
        { error: "Akun member tidak ditemukan." },
        { status: 404 }
      );
    }

    const updatedMember: MemberAccount = {
      ...target,
      avatar_url: avatarUrl,
      updated_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      members: store.members.map((m) =>
        m.id === target.id ? updatedMember : m
      ),
    });

    revalidatePath("/member");
    revalidatePath("/");
    revalidatePath("/admin/orders");
    return NextResponse.json({
      ok: true,
      url: avatarUrl,
      member: toPublicMember(updatedMember),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengupload foto profil.",
      },
      { status: 500 }
    );
  }
}
