import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { readLocalStore, writeLocalStore } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  ClientOrder,
  MemberAccount,
  ORDER_STATUS_OPTIONS,
  OrderStatus,
  PointTransaction,
} from "@/types/database";

const VALID_STATUSES = new Set<OrderStatus>(
  ORDER_STATUS_OPTIONS.map((o) => o.value)
);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = (await req.json()) as {
      status?: OrderStatus;
      admin_notes?: string | null;
    };

    const nowIso = new Date().toISOString();
    const updates: {
      status?: OrderStatus;
      admin_notes?: string | null;
      points_awarded?: boolean;
      updated_at: string;
    } = {
      updated_at: nowIso,
    };

    if (body.status && VALID_STATUSES.has(body.status)) {
      updates.status = body.status;
    }
    if (typeof body.admin_notes === "string") {
      updates.admin_notes = body.admin_notes.trim().slice(0, 1000) || null;
    } else if (body.admin_notes === null) {
      updates.admin_notes = null;
    }

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Supabase tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: existingRow } = await supabase
        .from("client_orders")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!existingRow) {
        return NextResponse.json(
          { error: "Order tidak ditemukan." },
          { status: 404 }
        );
      }

      const existing = existingRow as ClientOrder;
      const shouldAwardPoints =
        updates.status === "selesai" &&
        Boolean(existing.member_id) &&
        !existing.points_awarded &&
        (existing.points_earned || 0) > 0;

      if (shouldAwardPoints) {
        updates.points_awarded = true;
      }

      const { data, error } = await supabase
        .from("client_orders")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Order tidak ditemukan." },
          { status: 404 }
        );
      }

      if (shouldAwardPoints && existing.member_id) {
        const pts = existing.points_earned || 0;
        const { data: mem } = await supabase
          .from("members")
          .select("points_balance, lifetime_points")
          .eq("id", existing.member_id)
          .maybeSingle();
        if (mem) {
          await supabase
            .from("members")
            .update({
              points_balance: (Number(mem.points_balance) || 0) + pts,
              lifetime_points: (Number(mem.lifetime_points) || 0) + pts,
              updated_at: nowIso,
            })
            .eq("id", existing.member_id);

          await supabase.from("point_transactions").insert({
            member_id: existing.member_id,
            type: "earn",
            points: pts,
            description: `✨ Poin dari order selesai ${existing.order_code}`,
            order_code: existing.order_code,
          });
        }
      }

      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      revalidatePath("/member");
      return NextResponse.json({
        ...(data as ClientOrder),
        points_just_awarded: shouldAwardPoints ? existing.points_earned || 0 : 0,
      });
    }

    const store = readLocalStore();
    const exists = store.orders.find((o) => o.id === id);
    if (!exists) {
      return NextResponse.json(
        { error: "Order tidak ditemukan." },
        { status: 404 }
      );
    }

    const shouldAwardPoints =
      updates.status === "selesai" &&
      Boolean(exists.member_id) &&
      !exists.points_awarded &&
      (exists.points_earned || 0) > 0;

    if (shouldAwardPoints) {
      updates.points_awarded = true;
    }

    const updatedOrder: ClientOrder = { ...exists, ...updates };
    let nextMembers: MemberAccount[] = store.members;
    let nextPointTransactions: PointTransaction[] = store.pointTransactions;

    if (shouldAwardPoints && exists.member_id) {
      const pts = exists.points_earned || 0;
      nextMembers = store.members.map((m) =>
        m.id === exists.member_id
          ? {
              ...m,
              points_balance: (m.points_balance || 0) + pts,
              lifetime_points: (m.lifetime_points || 0) + pts,
              updated_at: nowIso,
            }
          : m
      );
      const earnTx: PointTransaction = {
        id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        member_id: exists.member_id,
        type: "earn",
        points: pts,
        description: `✨ Poin dari order selesai ${exists.order_code}`,
        order_code: exists.order_code,
        created_at: nowIso,
      };
      nextPointTransactions = [earnTx, ...store.pointTransactions];
    }

    writeLocalStore({
      ...store,
      orders: store.orders.map((o) => (o.id === id ? updatedOrder : o)),
      members: nextMembers,
      pointTransactions: nextPointTransactions,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/member");
    return NextResponse.json({
      ...updatedOrder,
      points_just_awarded: shouldAwardPoints ? exists.points_earned || 0 : 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui data order." },
      { status: 400 }
    );
  }
}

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
    const supabase = await createServerSupabaseClient();
    await supabase?.from("client_orders").delete().eq("id", id);
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    return NextResponse.json({ ok: true });
  }

  const store = readLocalStore();
  writeLocalStore({
    ...store,
    orders: store.orders.filter((o) => o.id !== id),
  });

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  return NextResponse.json({ ok: true });
}
