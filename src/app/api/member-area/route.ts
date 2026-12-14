import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMemberSession, toPublicMember } from "@/lib/member-auth";
import { PORTFOLIO_UPLOAD_BONUS_POINTS } from "@/lib/loyalty";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { fetchMemberShowcases } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  ClientOrder,
  MemberAccount,
  MemberShowcasePost,
  normalizePortfolioCategory,
  PointTransaction,
} from "@/types/database";

function sanitizeSlideUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((u) => String(u || "").trim())
    .filter(
      (u) =>
        u.startsWith("/api/media/") ||
        u.startsWith("/images/") ||
        u.startsWith("https://")
    )
    .slice(0, 20);
}

export async function GET() {
  const posts = await fetchMemberShowcases();
  return NextResponse.json(posts);
}

export async function POST(req: Request) {
  const sessionMember = await getMemberSession();
  if (!sessionMember) {
    return NextResponse.json(
      { error: "Silakan login sebagai Member terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      order_code?: string;
      title?: string;
      category?: string;
      media_type?: "feed" | "instastory";
      caption?: string;
      slides?: string[];
      instagram_url?: string;
    };

    const title = (body.title || "").trim().slice(0, 120);
    const slides = sanitizeSlideUrls(body.slides);
    const requestedOrderCode = (body.order_code || "").trim();

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Judul karya minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (slides.length === 0) {
      return NextResponse.json(
        { error: "Upload minimal 1 slide gambar hasil desain terlebih dahulu." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const mediaType = body.media_type === "instastory" ? "instastory" : "feed";
    const category = normalizePortfolioCategory(body.category);
    const caption =
      (body.caption || "").trim().slice(0, 800) ||
      `Hasil desain ${category} oleh ALAMDA CREACTIVE STUDIO untuk ${sessionMember.full_name}.`;

    let instagramUrl = (body.instagram_url || "").trim().slice(0, 300) || null;
    if (!instagramUrl && sessionMember.instagram_username) {
      const cleanHandle = sessionMember.instagram_username.replace(/^@+/, "");
      if (cleanHandle) {
        instagramUrl = `https://instagram.com/${cleanHandle}`;
      }
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: memberOrders } = await supabase
        .from("client_orders")
        .select("*")
        .eq("member_id", sessionMember.id)
        .neq("status", "dibatalkan");

      const validOrders = (memberOrders as ClientOrder[]) || [];
      if (validOrders.length === 0) {
        return NextResponse.json(
          {
            error:
              "Hanya member yang sudah pernah order di ALAMDA CREACTIVE STUDIO yang bisa mengupload karya di Member Area.",
          },
          { status: 403 }
        );
      }

      const matchedOrder = requestedOrderCode
        ? validOrders.find((o) => o.order_code === requestedOrderCode)
        : validOrders[0];

      if (!matchedOrder) {
        return NextResponse.json(
          { error: "Kode order tidak ditemukan di akun member kamu." },
          { status: 400 }
        );
      }

      const { data: existingForOrder } = await supabase
        .from("member_showcases")
        .select("id")
        .eq("member_id", sessionMember.id)
        .eq("order_code", matchedOrder.order_code)
        .maybeSingle();

      const shouldAwardBonus = !existingForOrder;

      const { data: created, error } = await supabase
        .from("member_showcases")
        .insert({
          member_id: sessionMember.id,
          member_name: sessionMember.full_name,
          member_handle: sessionMember.instagram_username || "",
          member_avatar: sessionMember.avatar_url || null,
          member_code: sessionMember.member_code,
          order_code: matchedOrder.order_code,
          title,
          category,
          media_type: mediaType,
          caption,
          cover_image: slides[0],
          slides,
          slide_count: slides.length,
          instagram_url: instagramUrl,
          likes_count: 0,
        })
        .select()
        .single();

      if (error || !created) {
        return NextResponse.json(
          { error: error?.message || "Gagal mempublikasikan karya di Member Area." },
          { status: 500 }
        );
      }

      let updatedMemberPublic = sessionMember;
      let pointsAwarded = 0;

      if (shouldAwardBonus) {
        pointsAwarded = PORTFOLIO_UPLOAD_BONUS_POINTS;
        const { data: memRow } = await supabase
          .from("members")
          .select("*")
          .eq("id", sessionMember.id)
          .maybeSingle();

        if (memRow) {
          const cur = memRow as MemberAccount;
          const { data: updatedMem } = await supabase
            .from("members")
            .update({
              points_balance: (cur.points_balance || 0) + pointsAwarded,
              lifetime_points: (cur.lifetime_points || 0) + pointsAwarded,
              updated_at: nowIso,
            })
            .eq("id", sessionMember.id)
            .select()
            .single();

          if (updatedMem) {
            updatedMemberPublic = toPublicMember(updatedMem as MemberAccount);
          }

          await supabase.from("point_transactions").insert({
            member_id: sessionMember.id,
            type: "bonus",
            points: pointsAwarded,
            description: `Bonus upload karya di Member Area: "${title}"`,
            order_code: matchedOrder.order_code,
          });
        }
      }

      revalidatePath("/member-area");
      revalidatePath("/member");
      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      return NextResponse.json(
        {
          ok: true,
          post: created as MemberShowcasePost,
          member: updatedMemberPublic,
          points_awarded: pointsAwarded,
        },
        { status: 201 }
      );
    }

    // Local persistent mode: writes ONLY to store.memberShowcases (never touches store.portfolios)
    const store = await readStoreAsync();
    const validOrders = store.orders.filter(
      (o) => o.member_id === sessionMember.id && o.status !== "dibatalkan"
    );

    if (validOrders.length === 0) {
      return NextResponse.json(
        {
          error:
            "Hanya member yang sudah pernah order di ALAMDA CREACTIVE STUDIO yang bisa mengupload karya di Member Area.",
        },
        { status: 403 }
      );
    }

    const matchedOrder = requestedOrderCode
      ? validOrders.find((o) => o.order_code === requestedOrderCode)
      : validOrders[0];

    if (!matchedOrder) {
      return NextResponse.json(
        { error: "Kode order tidak ditemukan di akun member kamu." },
        { status: 400 }
      );
    }

    const alreadyUploadedForOrder = store.memberShowcases.some(
      (s) =>
        s.member_id === sessionMember.id &&
        s.order_code === matchedOrder.order_code
    );
    const pointsAwarded = alreadyUploadedForOrder
      ? 0
      : PORTFOLIO_UPLOAD_BONUS_POINTS;

    const newPost: MemberShowcasePost = {
      id: `mshow-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      member_id: sessionMember.id,
      member_name: sessionMember.full_name,
      member_handle: sessionMember.instagram_username || "",
      member_avatar: sessionMember.avatar_url || null,
      member_code: sessionMember.member_code,
      order_code: matchedOrder.order_code,
      title,
      category,
      media_type: mediaType,
      caption,
      cover_image: slides[0],
      slides,
      slide_count: slides.length,
      instagram_url: instagramUrl,
      likes_count: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let nextMembers = store.members;
    let nextPointTx = store.pointTransactions;
    let updatedMemberPublic = sessionMember;

    if (pointsAwarded > 0) {
      nextMembers = store.members.map((m) => {
        if (m.id !== sessionMember.id) return m;
        const updated: MemberAccount = {
          ...m,
          points_balance: (m.points_balance || 0) + pointsAwarded,
          lifetime_points: (m.lifetime_points || 0) + pointsAwarded,
          updated_at: nowIso,
        };
        updatedMemberPublic = toPublicMember(updated);
        return updated;
      });

      const bonusTx: PointTransaction = {
        id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        member_id: sessionMember.id,
        type: "bonus",
        points: pointsAwarded,
        description: `Bonus upload karya di Member Area: "${title}"`,
        order_code: matchedOrder.order_code,
        created_at: nowIso,
      };
      nextPointTx = [bonusTx, ...store.pointTransactions];
    }

    await writeStoreAsync({
      ...store,
      memberShowcases: [newPost, ...store.memberShowcases],
      members: nextMembers,
      pointTransactions: nextPointTx,
    });

    revalidatePath("/member-area");
    revalidatePath("/member");
    revalidatePath("/admin");
    revalidatePath("/admin/orders");

    return NextResponse.json(
      {
        ok: true,
        post: newPost,
        member: updatedMemberPublic,
        points_awarded: pointsAwarded,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengupload karya di Member Area." },
      { status: 400 }
    );
  }
}
