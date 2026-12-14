import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getStorageBackendMode } from "@/lib/local-store";
import {
  getSupabaseConfig,
  getSupabaseServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const mode = getStorageBackendMode();
  const { url, anonKey } = getSupabaseConfig();
  const hasServiceRole = Boolean(getSupabaseServiceRoleKey());
  const configured = isSupabaseConfigured();

  const detectedKeys = Object.keys(process.env).filter(
    (k) => /SUPABASE/i.test(k) && Boolean((process.env[k] || "").trim())
  );

  if (!configured) {
    return NextResponse.json({
      mode,
      configured: false,
      connected: false,
      hasUrl: Boolean(url),
      hasAnonKey: Boolean(anonKey),
      hasServiceRole,
      detectedKeys,
      message:
        "Environment variable Supabase belum terdeteksi di server ini. Pastikan Supabase sudah dihubungkan ke project Vercel ini lalu lakukan Redeploy.",
    });
  }

  try {
    const supabase = await createAdminSupabaseClient();
    if (!supabase) {
      return NextResponse.json({
        mode,
        configured: true,
        connected: false,
        hasUrl: Boolean(url),
        hasAnonKey: Boolean(anonKey),
        hasServiceRole,
        detectedKeys,
        message: "Gagal membuat client Supabase.",
      });
    }

    const [portfoliosCheck, ordersCheck, settingsCheck] = await Promise.all([
      supabase.from("portfolios").select("id", { count: "exact", head: true }),
      supabase.from("client_orders").select("id", { count: "exact", head: true }),
      supabase.from("settings").select("id", { count: "exact", head: true }),
    ]);

    const firstError =
      portfoliosCheck.error || ordersCheck.error || settingsCheck.error;

    if (firstError) {
      return NextResponse.json({
        mode,
        configured: true,
        connected: false,
        hasUrl: Boolean(url),
        hasAnonKey: Boolean(anonKey),
        hasServiceRole,
        detectedKeys,
        error: firstError.message,
        message: /relation .* does not exist|schema cache/i.test(
          firstError.message
        )
          ? "Supabase terhubung, tetapi tabel belum dibuat. Jalankan isi supabase/schema.sql di Supabase SQL Editor."
          : `Error akses tabel Supabase: ${firstError.message}`,
      });
    }

    return NextResponse.json({
      mode,
      configured: true,
      connected: true,
      hasUrl: Boolean(url),
      hasAnonKey: Boolean(anonKey),
      hasServiceRole,
      detectedKeys,
      counts: {
        portfolios: portfoliosCheck.count ?? 0,
        orders: ordersCheck.count ?? 0,
        settings: settingsCheck.count ?? 0,
      },
      message: "Terhubung dan sinkron dengan Supabase Cloud.",
    });
  } catch (err) {
    return NextResponse.json({
      mode,
      configured: true,
      connected: false,
      hasUrl: Boolean(url),
      hasAnonKey: Boolean(anonKey),
      hasServiceRole,
      detectedKeys,
      error: err instanceof Error ? err.message : "Unknown error",
      message: "Gagal menghubungi server Supabase.",
    });
  }
}
