import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { getMemberSession } from "@/lib/member-auth";
import { calculateOrderPoints } from "@/lib/loyalty";
import { readLocalStore, writeLocalStore } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  ClientOrder,
  MemberAccount,
  normalizePortfolioCategory,
} from "@/types/database";

function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `DF-${y}${m}${d}-${rand}`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return NextResponse.json([]);
    const { data, error } = await supabase
      .from("client_orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(data || []);
  }

  const store = readLocalStore();
  const sorted = [...store.orders].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return NextResponse.json(sorted);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<ClientOrder>;
    const clientName = (body.client_name || "").trim().slice(0, 120);
    const instagramUsername = (body.instagram_username || "")
      .trim()
      .slice(0, 80);

    if (!clientName || !instagramUsername) {
      return NextResponse.json(
        { error: "Nama lengkap dan username Instagram wajib diisi." },
        { status: 400 }
      );
    }

    const sanitizedDetails: Record<string, string> = {};
    if (body.moment_details && typeof body.moment_details === "object") {
      for (const [key, val] of Object.entries(body.moment_details)) {
        const cleanVal = String(val || "").trim().slice(0, 200);
        if (cleanVal) {
          sanitizedDetails[key.slice(0, 60)] = cleanVal;
        }
      }
    }

    const nowIso = new Date().toISOString();
    const orderCode = generateOrderCode();
    const serviceType =
      body.service_type === "instastory" ? "instastory" : "feed";
    const quantity = Math.max(1, Math.min(50, Number(body.quantity) || 1));
    const unitPrice = Math.max(0, Number(body.unit_price) || 0);
    const addonPrice = body.include_addon
      ? Math.max(0, Number(body.addon_price) || 0)
      : 0;
    const estimatedTotal = Math.max(
      0,
      Number(body.estimated_total) || quantity * unitPrice + addonPrice
    );

    // Check if client is currently logged in as a Member (guests stay null — guest order always allowed!)
    const memberSession = await getMemberSession();
    const memberId = memberSession?.id || null;
    const pointsEarned = memberSession
      ? calculateOrderPoints(
          estimatedTotal,
          Boolean(body.include_addon),
          Boolean(body.use_fast_track),
          memberSession.lifetime_points || 0
        )
      : 0;

    let appliedVoucherCode: string | null = null;
    let appliedVoucherTitle: string | null = null;
    const requestedVoucherCode = (body.voucher_code || "").trim();

    if (memberSession && requestedVoucherCode) {
      const matchedVoucher = (memberSession.vouchers || []).find(
        (v) => v.code === requestedVoucherCode && v.status === "active"
      );
      if (matchedVoucher) {
        appliedVoucherCode = matchedVoucher.code;
        appliedVoucherTitle = matchedVoucher.title;
      }
    }

    const payload = {
      order_code: orderCode,
      client_name: clientName,
      instagram_username: instagramUsername.startsWith("@")
        ? instagramUsername
        : `@${instagramUsername}`,
      tiktok_username: body.tiktok_username
        ? body.tiktok_username.trim().startsWith("@")
          ? body.tiktok_username.trim().slice(0, 80)
          : `@${body.tiktok_username.trim().slice(0, 79)}`
        : null,
      moment_category: normalizePortfolioCategory(body.moment_category),
      moment_details: sanitizedDetails,
      design_concept: (body.design_concept || "").trim().slice(0, 180),
      service_type: serviceType as "feed" | "instastory",
      quantity,
      unit_price: unitPrice,
      include_addon: Boolean(body.include_addon),
      addon_price: addonPrice,
      use_fast_track: Boolean(body.use_fast_track),
      estimated_total: estimatedTotal,
      drive_link: body.drive_link ? body.drive_link.trim().slice(0, 500) : null,
      notes: body.notes ? body.notes.trim().slice(0, 1000) : null,
      status: "baru" as const,
      admin_notes: null,
      member_id: memberId,
      points_earned: pointsEarned,
      points_awarded: false,
      voucher_code: appliedVoucherCode,
      voucher_title: appliedVoucherTitle,
    };

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase tidak tersedia." },
          { status: 500 }
        );
      }

      const { data, error } = await supabase
        .from("client_orders")
        .insert(payload)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      // Mark redeemed voucher as used on member account
      if (memberId && appliedVoucherCode) {
        const { data: memRow } = await supabase
          .from("members")
          .select("vouchers")
          .eq("id", memberId)
          .maybeSingle();
        if (memRow && Array.isArray(memRow.vouchers)) {
          const updatedVouchers = (
            memRow.vouchers as MemberAccount["vouchers"]
          ).map((v) =>
            v.code === appliedVoucherCode
              ? {
                  ...v,
                  status: "used" as const,
                  used_at: nowIso,
                  used_order_code: orderCode,
                }
              : v
          );
          await supabase
            .from("members")
            .update({ vouchers: updatedVouchers, updated_at: nowIso })
            .eq("id", memberId);
        }
      }

      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      revalidatePath("/member");
      return NextResponse.json(data, { status: 201 });
    }

    const store = readLocalStore();
    const created: ClientOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const nextMembers =
      memberId && appliedVoucherCode
        ? store.members.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  vouchers: (m.vouchers || []).map((v) =>
                    v.code === appliedVoucherCode
                      ? {
                          ...v,
                          status: "used" as const,
                          used_at: nowIso,
                          used_order_code: orderCode,
                        }
                      : v
                  ),
                  updated_at: nowIso,
                }
              : m
          )
        : store.members;

    writeLocalStore({
      ...store,
      orders: [created, ...store.orders],
      members: nextMembers,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/member");
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal mencatat data order." },
      { status: 400 }
    );
  }
}
