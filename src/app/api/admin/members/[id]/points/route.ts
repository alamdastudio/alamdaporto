import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { toPublicMember } from "@/lib/member-auth";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { MemberAccount, PointTransaction } from "@/types/database";

export async function POST(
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
      delta?: number;
      description?: string;
    };
    const delta = Math.round(Number(body.delta) || 0);
    if (delta === 0) {
      return NextResponse.json(
        { error: "Jumlah poin tidak boleh 0." },
        { status: 400 }
      );
    }
    const desc =
      (body.description || "").trim().slice(0, 160) ||
      (delta > 0
        ? "Bonus poin dari ALAMDA CREACTIVE STUDIO"
        : "Penyesuaian poin oleh Administrator");

    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const supabase = await createAdminSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: current } = await supabase
        .from("members")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!current) {
        return NextResponse.json(
          { error: "Member tidak ditemukan." },
          { status: 404 }
        );
      }

      const acc = current as MemberAccount;
      const nextBalance = Math.max(0, acc.points_balance + delta);
      const nextLifetime =
        delta > 0 ? acc.lifetime_points + delta : acc.lifetime_points;

      const { data: updated } = await supabase
        .from("members")
        .update({
          points_balance: nextBalance,
          lifetime_points: nextLifetime,
          updated_at: nowIso,
        })
        .eq("id", id)
        .select()
        .single();

      await supabase.from("point_transactions").insert({
        member_id: id,
        type: delta > 0 ? "bonus" : "adjust",
        points: delta,
        description: desc,
      });

      revalidatePath("/admin/orders");
      revalidatePath("/member");
      return NextResponse.json({
        ok: true,
        member: toPublicMember(updated as MemberAccount),
      });
    }

    const store = await readStoreAsync();
    const target = store.members.find((m) => m.id === id);
    if (!target) {
      return NextResponse.json(
        { error: "Member tidak ditemukan." },
        { status: 404 }
      );
    }

    const updatedMember: MemberAccount = {
      ...target,
      points_balance: Math.max(0, target.points_balance + delta),
      lifetime_points:
        delta > 0 ? target.lifetime_points + delta : target.lifetime_points,
      updated_at: nowIso,
    };

    const tx: PointTransaction = {
      id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      member_id: id,
      type: delta > 0 ? "bonus" : "adjust",
      points: delta,
      description: desc,
      order_code: null,
      created_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      members: store.members.map((m) => (m.id === id ? updatedMember : m)),
      pointTransactions: [tx, ...store.pointTransactions],
    });

    revalidatePath("/admin/orders");
    revalidatePath("/member");
    return NextResponse.json({
      ok: true,
      member: toPublicMember(updatedMember),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyesuaikan poin member." },
      { status: 400 }
    );
  }
}
