import nodemailer from "nodemailer";
import { ClientOrder, SiteSettings } from "@/types/database";
import { formatRupiah } from "@/lib/utils";

export interface NotificationChannelStatus {
  gmail: {
    configured: boolean;
    recipient: string;
  };
  whatsapp: {
    configured: boolean;
    provider: "fonnte" | "callmebot" | "webhook" | "none";
    target: string;
  };
}

export interface NotificationDispatchResult {
  gmail: { sent: boolean; skipped?: boolean; error?: string };
  whatsapp: { sent: boolean; skipped?: boolean; provider?: string; error?: string };
}

function normalizePhone62(raw: string): string {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return `62${digits}`;
}

export function getNotificationChannelsStatus(
  settings?: Partial<SiteSettings>
): NotificationChannelStatus {
  const gmailUser = (process.env.GMAIL_USER || "").trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const recipient = (
    process.env.ADMIN_NOTIFY_EMAIL ||
    settings?.email ||
    gmailUser ||
    ""
  ).trim();

  const fonnteToken = (process.env.FONNTE_TOKEN || "").trim();
  const callmebotKey = (process.env.CALLMEBOT_API_KEY || "").trim();
  const webhookUrl = (process.env.WHATSAPP_WEBHOOK_URL || "").trim();
  const targetWa = normalizePhone62(
    process.env.ADMIN_WHATSAPP_NUMBER || settings?.whatsapp_number || ""
  );

  let waProvider: "fonnte" | "callmebot" | "webhook" | "none" = "none";
  if (fonnteToken) waProvider = "fonnte";
  else if (callmebotKey) waProvider = "callmebot";
  else if (webhookUrl) waProvider = "webhook";

  return {
    gmail: {
      configured: Boolean(gmailUser && gmailPass && recipient),
      recipient,
    },
    whatsapp: {
      configured: waProvider !== "none" && Boolean(targetWa || webhookUrl),
      provider: waProvider,
      target: targetWa,
    },
  };
}

function escapeHtml(text: string): string {
  return (text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOrderWhatsAppText(order: ClientOrder, settings: SiteSettings): string {
  const serviceLabel =
    order.service_type === "instastory"
      ? `Instastory (${order.quantity} frame)`
      : `Feed Carousel (${order.quantity} slide)`;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://alamdaporto.vercel.app"
  ).replace(/\/+$/, "");

  const lines = [
    `🔔 *ORDER BARU MASUK — ${settings.brand_name || "ALAMDA CREACTIVE STUDIO"}*`,
    ``,
    `• Kode: *${order.order_code}*`,
    `• Klien: *${order.client_name}*`,
    order.client_whatsapp ? `• WA Klien: ${order.client_whatsapp}` : null,
    `• Instagram: ${order.instagram_username}`,
    order.tiktok_username ? `• TikTok: ${order.tiktok_username}` : null,
    `• Tema: ${order.moment_category}`,
    `• Paket: ${serviceLabel}${order.include_addon ? " + Add-on Footage" : ""}`,
    `• Estimasi: *${formatRupiah(order.estimated_total)}*`,
    order.drive_link ? `• Link Foto: ${order.drive_link}` : null,
    order.notes ? `• Catatan: ${order.notes}` : null,
    ``,
    `Buka Admin: ${siteUrl}/admin`,
  ].filter(Boolean);

  return lines.join("\n");
}

function buildOrderEmailHtml(order: ClientOrder, settings: SiteSettings): string {
  const serviceLabel =
    order.service_type === "instastory"
      ? `Instastory (${order.quantity} frame)`
      : `Feed Carousel (${order.quantity} slide)`;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://alamdaporto.vercel.app"
  ).replace(/\/+$/, "");

  const clientWaDigits = normalizePhone62(order.client_whatsapp || "");
  const clientWaHref = clientWaDigits
    ? `https://wa.me/${clientWaDigits}?text=${encodeURIComponent(
        `Halo Kak ${order.client_name}, order ${order.order_code} sudah kami terima di ${
          settings.brand_name || "ALAMDA CREACTIVE STUDIO"
        }.`
      )}`
    : "";

  const rows: [string, string][] = [
    ["Kode Order", order.order_code],
    ["Nama Klien", order.client_name],
    ["WhatsApp Klien", order.client_whatsapp || "-"],
    ["Instagram", order.instagram_username || "-"],
    ["TikTok", order.tiktok_username || "-"],
    ["Kategori Tema", order.moment_category],
    ["Konsep Desain", order.design_concept || "-"],
    [
      "Paket Layanan",
      `${serviceLabel}${order.include_addon ? " + Add-on Footage" : ""}`,
    ],
    ["Estimasi Total", formatRupiah(order.estimated_total)],
    ["Link Foto / Drive", order.drive_link || "-"],
    ["Catatan", order.notes || "-"],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #ececef;color:#6e6e73;font-size:13px;width:36%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #ececef;color:#1d1d1f;font-size:13px;font-weight:600;vertical-align:top;">${escapeHtml(val)}</td>
        </tr>
      `
    )
    .join("");

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f7;padding:28px 16px;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e5e5ea;">
        <div style="background:#111113;padding:22px 24px;color:#ffffff;">
          <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#a1a1a6;">Notifikasi Order Baru</div>
          <div style="font-size:20px;font-weight:700;margin-top:4px;">${escapeHtml(
            settings.brand_name || "ALAMDA CREACTIVE STUDIO"
          )}</div>
        </div>
        <div style="padding:20px 24px;">
          <p style="margin:0 0 16px;font-size:14px;color:#1d1d1f;line-height:1.5;">
            Ada pesanan baru masuk dari <strong>${escapeHtml(order.client_name)}</strong> (${escapeHtml(
    order.order_code
  )}).
          </p>
          <table style="width:100%;border-collapse:collapse;border:1px solid #ececef;border-radius:12px;overflow:hidden;">
            ${rowsHtml}
          </table>
          <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap;">
            <a href="${siteUrl}/admin" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:11px 18px;border-radius:999px;">
              Buka Dashboard Admin
            </a>
            ${
              clientWaHref
                ? `<a href="${clientWaHref}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:11px 18px;border-radius:999px;margin-left:8px;">Chat WA Klien</a>`
                : ""
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

async function sendViaGmail(
  subject: string,
  html: string,
  text: string,
  settings: SiteSettings
): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const gmailUser = (process.env.GMAIL_USER || "").trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const recipient = (
    process.env.ADMIN_NOTIFY_EMAIL ||
    settings.email ||
    gmailUser ||
    ""
  ).trim();

  if (!gmailUser || !gmailPass || !recipient) {
    return { sent: false, skipped: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    await transporter.sendMail({
      from: `"${settings.brand_name || "ALAMDA CREACTIVE STUDIO"}" <${gmailUser}>`,
      to: recipient,
      subject,
      text,
      html,
    });

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Gagal kirim email Gmail",
    };
  }
}

async function sendViaWhatsAppAdmin(
  message: string,
  order: ClientOrder | null,
  settings: SiteSettings
): Promise<{ sent: boolean; skipped?: boolean; provider?: string; error?: string }> {
  const fonnteToken = (process.env.FONNTE_TOKEN || "").trim();
  const callmebotKey = (process.env.CALLMEBOT_API_KEY || "").trim();
  const webhookUrl = (process.env.WHATSAPP_WEBHOOK_URL || "").trim();
  const targetWa = normalizePhone62(
    process.env.ADMIN_WHATSAPP_NUMBER || settings.whatsapp_number || ""
  );

  if (fonnteToken && targetWa) {
    try {
      const formData = new URLSearchParams();
      formData.set("target", targetWa);
      formData.set("message", message);
      formData.set("countryCode", "62");

      const res = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: fonnteToken,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });
      const json = (await res.json().catch(() => ({}))) as {
        status?: boolean;
        reason?: string;
      };
      if (!res.ok || json.status === false) {
        return {
          sent: false,
          provider: "fonnte",
          error: json.reason || `Fonnte HTTP ${res.status}`,
        };
      }
      return { sent: true, provider: "fonnte" };
    } catch (err) {
      return {
        sent: false,
        provider: "fonnte",
        error: err instanceof Error ? err.message : "Gagal kirim via Fonnte",
      };
    }
  }

  if (callmebotKey && targetWa) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        targetWa
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(
        callmebotKey
      )}`;
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) {
        return {
          sent: false,
          provider: "callmebot",
          error: `CallMeBot HTTP ${res.status}`,
        };
      }
      return { sent: true, provider: "callmebot" };
    } catch (err) {
      return {
        sent: false,
        provider: "callmebot",
        error: err instanceof Error ? err.message : "Gagal kirim via CallMeBot",
      };
    }
  }

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: targetWa,
          message,
          order,
        }),
      });
      if (!res.ok) {
        return {
          sent: false,
          provider: "webhook",
          error: `Webhook HTTP ${res.status}`,
        };
      }
      return { sent: true, provider: "webhook" };
    } catch (err) {
      return {
        sent: false,
        provider: "webhook",
        error: err instanceof Error ? err.message : "Gagal kirim via Webhook",
      };
    }
  }

  return { sent: false, skipped: true, provider: "none" };
}

export async function sendNewOrderNotifications(
  order: ClientOrder,
  settings: SiteSettings
): Promise<NotificationDispatchResult> {
  const waText = buildOrderWhatsAppText(order, settings);
  const emailSubject = `[Order Baru ${order.order_code}] ${order.client_name} — ${order.moment_category}`;
  const emailHtml = buildOrderEmailHtml(order, settings);

  const [gmailRes, waRes] = await Promise.all([
    sendViaGmail(emailSubject, emailHtml, waText, settings),
    sendViaWhatsAppAdmin(waText, order, settings),
  ]);

  return {
    gmail: gmailRes,
    whatsapp: waRes,
  };
}

export async function sendTestNotifications(
  settings: SiteSettings
): Promise<NotificationDispatchResult> {
  const nowText = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const testMsg = `✅ Tes Notifikasi Otomatis ${
    settings.brand_name || "ALAMDA CREACTIVE STUDIO"
  } berhasil terkirim (${nowText} WIB). Setiap order baru akan otomatis masuk ke sini.`;

  const testHtml = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:24px;background:#f5f5f7;">
      <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;border:1px solid #e5e5ea;">
        <h2 style="margin:0 0 8px;color:#1d1d1f;font-size:18px;">Notifikasi Gmail Aktif</h2>
        <p style="margin:0;color:#424245;font-size:14px;line-height:1.5;">${escapeHtml(
          testMsg
        )}</p>
      </div>
    </div>
  `;

  const [gmailRes, waRes] = await Promise.all([
    sendViaGmail(
      `[Tes Notifikasi] ${settings.brand_name || "ALAMDA CREACTIVE STUDIO"}`,
      testHtml,
      testMsg,
      settings
    ),
    sendViaWhatsAppAdmin(testMsg, null, settings),
  ]);

  return {
    gmail: gmailRes,
    whatsapp: waRes,
  };
}
