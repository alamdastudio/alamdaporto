import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMemberSession, toPublicMember } from "@/lib/member-auth";
import { generateVoucherCode } from "@/lib/loyalty";
import { readStoreAsync, writeStoreAsync } from "@/lib/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  MemberAccount,
  MemberVoucher,
  PointTransaction,
  REWARD_CATALOG,
} from "@/types/database";

export async function POST(req: Request) {
  const sessionMember = await getMemberSession();
  if (!sessionMember) {
    return NextResponse.json(
      { error: "Silakan login sebagai Member terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { reward_id?: string };
    const reward = REWARD_CATALOG.find((r) => r.id === body.reward_id);
    if (!reward) {
      return NextResponse.json(
        { error: "Hadiah tidak ditemukan." },
        { status: 404 }
      );
    }

    const nowIso = new Date().toISOString();
    const voucher: MemberVoucher = {
      code: generateVoucherCode(reward.id),
      reward_id: reward.id,
      title: reward.title,
      description: reward.description,
      points_cost: reward.pointsCost,
      status: "active",
      created_at: nowIso,
      used_at: null,
      used_order_code: null,
    };

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Database tidak tersedia." },
          { status: 500 }
        );
      }

      const { data: current } = await supabase
        .from("members")
        .select("*")
        .eq("id", sessionMember.id)
        .maybeSingle();

      if (!current) {
        return NextResponse.json(
          { error: "Akun member tidak ditemukan." },
          { status: 404 }
        );
      }

      const memberAcc = current as MemberAccount;
      if (memberAcc.points_balance < reward.pointsCost) {
        return NextResponse.json(
          {
            error: `Poin kamu belum cukup. Butuh ${reward.pointsCost} poin, saldo saat ini ${memberAcc.points_balance} poin.`,
          },
          { status: 400 }
        );
      }

      const nextBalance = memberAcc.points_balance - reward.pointsCost;
      const nextVouchers = [voucher, ...(memberAcc.vouchers || [])];

      const { data: updated, error } = await supabase
        .from("members")
        .update({
          points_balance: nextBalance,
          vouchers: nextVouchers,
          updated_at: nowIso,
        })
        .eq("id", sessionMember.id)
        .select()
        .single();

      if (error || !updated) {
        return NextResponse.json(
          { error: error?.message || "Gagal menukar poin." },
          { status: 500 }
        );
      }

      await supabase.from("point_transactions").insert({
        member_id: sessionMember.id,
        type: "redeem",
        points: -reward.pointsCost,
        description: `Tukar poin: ${reward.shortTitle} (${voucher.code})`,
      });

      revalidatePath("/member");
      revalidatePath("/");
      return NextResponse.json({
        ok: true,
        voucher,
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

    if (target.points_balance < reward.pointsCost) {
      return NextResponse.json(
        {
          error: `Poin kamu belum cukup. Butuh ${reward.pointsCost} poin, saldo saat ini ${target.points_balance} poin.`,
        },
        { status: 400 }
      );
    }

    const updatedMember: MemberAccount = {
      ...target,
      points_balance: target.points_balance - reward.pointsCost,
      vouchers: [voucher, ...(target.vouchers || [])],
      updated_at: nowIso,
    };

    const tx: PointTransaction = {
      id: `ptx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      member_id: target.id,
      type: "redeem",
      points: -reward.pointsCost,
      description: `Tukar poin: ${reward.shortTitle} (${voucher.code})`,
      order_code: null,
      created_at: nowIso,
    };

    await writeStoreAsync({
      ...store,
      members: store.members.map((m) =>
        m.id === target.id ? updatedMember : m
      ),
      pointTransactions: [tx, ...store.pointTransactions],
    });

    revalidatePath("/member");
    revalidatePath("/");
    return NextResponse.json({
      ok: true,
      voucher,
      member: toPublicMember(updatedMember),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses penukaran poin." },
      { status: 400 }
    );
  }
}
