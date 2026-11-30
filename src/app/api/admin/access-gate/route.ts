import { NextResponse } from "next/server";
import {
  setAdminGateCookie,
  verifyAdminAccessCode,
} from "@/lib/admin-auth";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string };
    const code = (body.code || "").trim();

    if (!code || !verifyAdminAccessCode(code)) {
      return NextResponse.json(
        { error: "Kode akses khusus tidak valid." },
        { status: 401 }
      );
    }

    await setAdminGateCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}
