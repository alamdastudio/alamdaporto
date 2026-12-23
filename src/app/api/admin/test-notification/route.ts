import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { fetchSettings } from "@/lib/data";
import {
  getNotificationChannelsStatus,
  sendTestNotifications,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await fetchSettings();
  return NextResponse.json({
    channels: getNotificationChannelsStatus(settings),
  });
}

export async function POST() {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await fetchSettings();
  const channels = getNotificationChannelsStatus(settings);
  const result = await sendTestNotifications(settings);

  return NextResponse.json({
    channels,
    result,
  });
}
