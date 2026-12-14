import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMemberSession, toPublicMember } from "@/lib/member-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MemberAccount } from "@/types/database";

function sanitizeAvatarUrl(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  const val = String(raw).trim();
  if (!val) return null;
  if (
    val.startsWith("/api/media/") ||
    val.startsWith("/images/") ||
    val.startsWith("https://")
  ) {
    return val.slice(0, 500);
  }
  return undefined;
}

export async function PATCH(req: Request) {
  const sessionMember = await getMemberSession();
  if (!sessionMember) {
    return NextResponse.json(
      { error: "Silakan login sebagai Member terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      full_name?: string;
      bio?: string | null;
      avatar_url?: string | null;
      instagram_username?: string;
      tiktok_username?: string | null;
      whatsapp_number?: string | null;
    };

    const fullName =
      typeof body.full_name === "string"
        ? body.full_name.trim().slice(0, 100)
        : sessionMember.full_name;

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter." },
        { status: 400 }
      );
    }

    const bio =
      body.bio === undefined
        ? sessionMember.bio ?? null
        : body.bio === null
        ? null
        : body.bio.trim().slice(0, 160) || null;

    const cleanAvatar = sanitizeAvatarUrl(body.avatar_url);
    const avatarUrl =
      cleanAvatar === undefined ? sessionMember.avatar_url ?? null : cleanAvatar;

    let instagram = sessionMember.instagram_username;
    if (typeof body.instagram_username === "string") {
      const trimmedIg = body.instagram_username.trim().slice(0, 80);
      instagram = trimmedIg
        ? trimmedIg.startsWith("@")
          ? trimmedIg
          : `@${trimmedIg}`
        : "";
    }

    let tiktok = sessionMember.tiktok_username ?? null;
    if (body.tiktok_username !== undefined) {
      const trimmedTt = (body.tiktok_username || "").trim().slice(0, 80);
      tiktok = trimmedTt
        ? trimmedTt.startsWith("@")
          ? trimmedTt
          : `@${trimmedTt}`
        : null;
    }

    let whatsapp = sessionMember.whatsapp_number ?? null;
    if (body.whatsapp_number !== undefined) {
      whatsapp = (body.whatsapp_number || "").trim().slice(0, 30) || null;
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

      const { data: updated, error } = await supabase
        .from("members")
        .update({
          full_name: fullName,
          bio,
          avatar_url: avatarUrl,
          instagram_username: instagram,
          tiktok_username: tiktok,
          whatsapp_number: whatsapp,
          updated_at: nowIso,
        })
        .eq("id", sessionMember.id)
        .select()
        .single();

      if (error || !updated) {
        return NextResponse.json(
          { error: error?.message || "Gagal memperbarui profil member." },
          { status: 500 }
        );
      }

      revalidatePath("/member");
      revalidatePath("/");
      revalidatePath("/admin/orders");
      return NextResponse.json({
        ok: true,
        member: toPublicMember(updated as MemberAccount),
      });
    }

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
      full_name: fullName,
      bio,
      avatar_url: avatarUrl,
      instagram_username: instagram,
      tiktok_username: tiktok,
      whatsapp_number: whatsapp,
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
      member: toPublicMember(updatedMember),
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan profil." },
      { status: 400 }
    );
  }
}
