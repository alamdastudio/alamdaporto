import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { fetchSettings } from "@/lib/data";
import { getMemberSession } from "@/lib/member-auth";
import { calculateOrderPoints } from "@/lib/loyalty";
import { sendNewOrderNotifications } from "@/lib/notifications";
import { normalizeExternalUrl } from "@/lib/utils";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import {
  ClientOrder,
  MemberAccount,
  ORDER_STATUS_OPTIONS,
  OrderStatus,
  PointTransaction,
  normalizePortfolioCategory,
} from "@/types/database";

const VALID_STATUSES = new Set<OrderStatus>(
  ORDER_STATUS_OPTIONS.map((o) => o.value)
);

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
    const supabase = await createAdminSupabaseClient();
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

  const store = await readStoreAsync();
  const sorted = [...store.orders].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return NextResponse.json(sorted);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<ClientOrder> & {
      is_admin_manual?: boolean;
    };
    const [adminSession, memberSession] = await Promise.all([
      getAdminSession(),
      getMemberSession(),
    ]);
    const isAdminManual = Boolean(body.is_admin_manual) && adminSession.isAdmin;

    const clientName = (body.client_name || "").trim().slice(0, 120);
    const rawIg = (body.instagram_username || "").trim().slice(0, 80);
    const instagramUsername =
      rawIg || (isAdminManual ? "-" : "");

    if (!clientName || !instagramUsername) {
      return NextResponse.json(
        {
          error: isAdminManual
            ? "Nama lengkap klien wajib diisi."
            : "Nama lengkap dan username Instagram wajib diisi.",
        },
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

    // Determine Member linkage:
    // - Regular visitors: use logged-in memberSession (or null for guest)
    // - Admin manual WA order: allow linking to any existing member_id (or null for non-member WA client)
    let memberId: string | null = null;
    let memberLifetimePoints = 0;

    if (isAdminManual) {
      const requestedMemberId =
        typeof body.member_id === "string" && body.member_id.trim()
          ? body.member_id.trim()
          : null;
      if (requestedMemberId) {
        if (isSupabaseConfigured()) {
          const supabase = await createAdminSupabaseClient();
          const { data: memRow } = (await supabase
            ?.from("members")
            .select("id, lifetime_points")
            .eq("id", requestedMemberId)
            .maybeSingle()) || { data: null };
          if (memRow) {
            memberId = String(memRow.id);
            memberLifetimePoints = Number(memRow.lifetime_points) || 0;
          }
        } else {
          const localMember = (await readStoreAsync()).members.find(
            (m) => m.id === requestedMemberId
          );
          if (localMember) {
            memberId = localMember.id;
            memberLifetimePoints = localMember.lifetime_points || 0;
          }
        }
      }
    } else if (memberSession) {
      memberId = memberSession.id;
      memberLifetimePoints = memberSession.lifetime_points || 0;
    }

    const pointsEarned = memberId
      ? calculateOrderPoints(
          estimatedTotal,
          Boolean(body.include_addon),
          Boolean(body.use_fast_track),
          memberLifetimePoints
        )
      : 0;

    const initialStatus: OrderStatus =
      isAdminManual && body.status && VALID_STATUSES.has(body.status)
        ? body.status
        : "baru";
    const shouldAwardPointsImmediately =
      isAdminManual &&
      initialStatus === "selesai" &&
      Boolean(memberId) &&
      pointsEarned > 0;

    let appliedVoucherCode: string | null = null;
    let appliedVoucherTitle: string | null = null;
    const requestedVoucherCode = (body.voucher_code || "").trim();

    if (!isAdminManual && memberSession && requestedVoucherCode) {
      const matchedVoucher = (memberSession.vouchers || []).find(
        (v) => v.code === requestedVoucherCode && v.status === "active"
      );
      if (matchedVoucher) {
        appliedVoucherCode = matchedVoucher.code;
        appliedVoucherTitle = matchedVoucher.title;
      }
    }

    const formattedIg =
      instagramUsername === "-"
        ? "-"
        : instagramUsername.startsWith("@")
        ? instagramUsername
        : `@${instagramUsername}`;

    const adminNotesVal =
      isAdminManual && typeof body.admin_notes === "string"
        ? body.admin_notes.trim().slice(0, 1000) || null
        : null;

    const clientWhatsappVal =
      isAdminManual && typeof body.client_whatsapp === "string"
        ? body.client_whatsapp.trim().slice(0, 32) || null
        : null;

    const dueDateVal =
      isAdminManual && typeof body.due_date === "string"
        ? body.due_date.trim().slice(0, 20) || null
        : null;

    const payload = {
      order_code: orderCode,
      client_name: clientName,
      instagram_username: formattedIg,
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
      drive_link: normalizeExternalUrl(body.drive_link)?.slice(0, 500) || null,
      notes: body.notes ? body.notes.trim().slice(0, 1000) : null,
      status: initialStatus,
      admin_notes: adminNotesVal,
      member_id: memberId,
      points_earned: pointsEarned,
      points_awarded: shouldAwardPointsImmediately,
      voucher_code: appliedVoucherCode,
      voucher_title: appliedVoucherTitle,
      client_whatsapp: clientWhatsappVal,
      due_date: dueDateVal,
      invoice_number: null as string | null,
      invoice_issued_at: null as string | null,
      payment_status:
        initialStatus === "selesai"
          ? ("lunas" as const)
          : ("belum_bayar" as const),
    };

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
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

      // Award points immediately if Admin recorded a completed manual order for a Member
      if (shouldAwardPointsImmediately && memberId) {
        const { data: mem } = await supabase
          .from("members")
          .select("points_balance, lifetime_points")
          .eq("id", memberId)
          .maybeSingle();
        if (mem) {
          await supabase
            .from("members")
            .update({
              points_balance: (Number(mem.points_balance) || 0) + pointsEarned,
              lifetime_points:
                (Number(mem.lifetime_points) || 0) + pointsEarned,
              updated_at: nowIso,
            })
            .eq("id", memberId);

          await supabase.from("point_transactions").insert({
            member_id: memberId,
            type: "earn",
            points: pointsEarned,
            description: `Poin dari order manual selesai ${orderCode}`,
            order_code: orderCode,
          });
        }
      }

      if (!isAdminManual && data) {
        try {
          const settings = await fetchSettings();
          await sendNewOrderNotifications(data as ClientOrder, settings);
        } catch {
          // Never fail order creation if notification delivery errors
        }
      }

      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      revalidatePath("/member");
      revalidatePath("/member-area");
      return NextResponse.json(data, { status: 201 });
    }

    const store = await readStoreAsync();
    const created: ClientOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let nextMembers = store.members;
    let nextTransactions = store.pointTransactions;

    if (memberId && appliedVoucherCode) {
      nextMembers = nextMembers.map((m) =>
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
      );
    }

    if (shouldAwardPointsImmediately && memberId) {
      nextMembers = nextMembers.map((m) =>
        m.id === memberId
          ? {
              ...m,
              points_balance: (m.points_balance || 0) + pointsEarned,
              lifetime_points: (m.lifetime_points || 0) + pointsEarned,
              updated_at: nowIso,
            }
          : m
      );
      const tx: PointTransaction = {
        id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        member_id: memberId,
        type: "earn",
        points: pointsEarned,
        description: `Poin dari order manual selesai ${orderCode}`,
        order_code: orderCode,
        created_at: nowIso,
      };
      nextTransactions = [tx, ...nextTransactions];
    }

    await writeStoreAsync({
      ...store,
      orders: [created, ...store.orders],
      members: nextMembers,
      pointTransactions: nextTransactions,
    });

    if (!isAdminManual) {
      try {
        const settings = await fetchSettings();
        await sendNewOrderNotifications(created, settings);
      } catch {
        // Never fail order creation if notification delivery errors
      }
    }

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/member");
    revalidatePath("/member-area");
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal mencatat data order." },
      { status: 400 }
    );
  }
}
