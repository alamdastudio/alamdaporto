"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  FileText,
  Send,
  Copy,
  Check,
  Printer,
  Phone,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { ClientOrder, MemberPublic, SiteSettings } from "@/types/database";
import {
  buildWhatsAppUrl,
  hexToRgba,
  isColorVeryDark,
  mixHex,
} from "@/lib/utils";

interface AdminInvoiceModalProps {
  order: ClientOrder | null;
  linkedMember?: MemberPublic | null;
  settings: SiteSettings;
  onClose: () => void;
  onUpdated: (updatedOrder: ClientOrder) => void;
}

interface StoredPaymentDetails {
  bank: string;
  account: string;
  holder: string;
  notes: string;
  thankYouNote: string;
  signerName: string;
  signerRole: string;
}

const PAYMENT_STORAGE_KEY = "alamda_studio_invoice_config_v2";

const DEFAULT_PAYMENT_CONFIG: StoredPaymentDetails = {
  bank: "Bank Jago",
  account: "505976989691",
  holder: "Firdausi",
  notes: "",
  thankYouNote:
    "Terima kasih banyak atas kepercayaan Anda kepada Alamda Creactive Studio! Kami sangat menghargai jika Anda berkenan memberikan testimoni positif mengenai hasil karya desain ini. Masukan Anda sangat berarti bagi kami untuk terus berkarya lebih baik lagi. Terima kasih atas kepercayaan dan dukungan Anda!",
  signerName: "Royhan Firdaus",
  signerRole: "Founder & Creative Director",
};

function formatRupiahCompact(amount: number): string {
  return (
    "Rp" +
    new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(Math.max(0, Math.round(amount)))
  );
}

function formatInvoiceDateEn(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function buildDefaultInvoiceNumber(order: ClientOrder): string {
  if (order.invoice_number) return order.invoice_number;
  const year = new Date().getFullYear();
  const numericTail = order.order_code.replace(/\D/g, "").slice(-3) || "001";
  return `INV-${year}-${numericTail}`;
}

function buildOrderDescription(order: ClientOrder): string {
  const baseService =
    order.service_type === "instastory"
      ? "Desain Instastory"
      : "Desain Feed Carousel";
  const detailValues = Object.values(order.moment_details || {})
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  const momentPart =
    detailValues.length > 0
      ? `Moment ${order.moment_category} ${detailValues[0]}`
      : `Moment ${order.moment_category}`;
  const conceptPart = order.design_concept ? ` - ${order.design_concept}` : "";
  return `${baseService} ${momentPart}${conceptPart}`;
}

function SignatureSvg({ className = "h-14 w-36" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M36 14 C41 36, 48 64, 58 84 M38 24 C56 18, 79 25, 76 42 C73 54, 49 62, 24 68 C45 58, 72 47, 94 45 C101 44, 102 52, 96 55 C90 58, 86 52, 92 47 M108 32 C107 42, 106 50, 108 55 C112 56, 118 44, 124 34 C122 44, 121 53, 126 54 C132 55, 138 44, 143 38 C142 46, 143 53, 149 52 C156 51, 163 36, 168 20 C165 36, 163 49, 168 51 C174 52, 181 36, 186 24 C184 37, 184 48, 194 49"
        stroke="#0F172A"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44 57 C78 52, 128 48, 176 46"
        stroke="#0F172A"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
}

export function AdminInvoiceModal({
  order,
  linkedMember = null,
  settings,
  onClose,
  onUpdated,
}: AdminInvoiceModalProps) {
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"belum_bayar" | "lunas">(
    "belum_bayar"
  );
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paymentCfg, setPaymentCfg] = useState<StoredPaymentDetails>(
    DEFAULT_PAYMENT_CONFIG
  );
  const [showEditor, setShowEditor] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!order) return;
    setInvoiceNumber(buildDefaultInvoiceNumber(order));
    setClientWhatsapp(
      order.client_whatsapp || linkedMember?.whatsapp_number || ""
    );
    setPaymentStatus(
      order.payment_status ||
        (order.status === "selesai" ? "lunas" : "belum_bayar")
    );
    setDiscountAmount(0);
    setError("");
    setCopied(false);

    try {
      const raw = localStorage.getItem(PAYMENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredPaymentDetails>;
        setPaymentCfg({ ...DEFAULT_PAYMENT_CONFIG, ...parsed });
      }
    } catch {
      // Ignore storage errors
    }
  }, [order, linkedMember]);

  useEffect(() => {
    if (!order) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [order, onClose]);

  // Dynamic Total Due highlight bar adapting to the active website theme color!
  const themeColor = useMemo(() => {
    const rawAccent = settings.accent_color || "#4F46E5";
    const neon = settings.dark_neon_color || "#A855F7";
    return isColorVeryDark(rawAccent) ? neon : rawAccent;
  }, [settings.accent_color, settings.dark_neon_color]);

  const totalBarBg = useMemo(
    () => mixHex(themeColor, "#FFFFFF", 0.34),
    [themeColor]
  );
  const totalBarBorder = useMemo(() => themeColor, [themeColor]);

  const issuedDateStr = useMemo(() => {
    if (!order) return "";
    return formatInvoiceDateEn(order.invoice_issued_at || new Date().toISOString());
  }, [order]);

  const mainSubtotal = useMemo(() => {
    if (!order) return 0;
    return order.quantity * order.unit_price;
  }, [order]);

  const subtotalAll = useMemo(() => {
    if (!order) return 0;
    return order.estimated_total;
  }, [order]);

  const totalDue = useMemo(
    () => Math.max(0, subtotalAll - Math.max(0, discountAmount)),
    [subtotalAll, discountAmount]
  );

  const descriptionText = useMemo(
    () => (order ? buildOrderDescription(order) : ""),
    [order]
  );

  const unitColumnLabel =
    order?.service_type === "instastory" ? "STORY" : "SLIDE";

  const studioDisplayName = "Alamda Creactive Studio";
  const studioContactLine = [
    settings.email || "alamda.studio@gmail.com",
    settings.whatsapp_number ? `+${settings.whatsapp_number.replace(/^\+/, "")}` : "+6285855179986",
    settings.instagram_handle || "@daofeed.in",
  ]
    .filter(Boolean)
    .join(" · ");

  const whatsappInvoiceMessage = useMemo(() => {
    if (!order) return "";
    const statusLabel = paymentStatus === "lunas" ? "PAID (LUNAS) ✅" : "UNPAID (Menunggu Pembayaran)";
    const lines = [
      `*INVOICE — ${studioDisplayName.toUpperCase()}*`,
      `_Creative & Visual Production_`,
      `────────────────────────`,
      `Invoice No  : *${invoiceNumber}*`,
      `Invoice Date: ${issuedDateStr}`,
      `Status      : *${statusLabel}*`,
      ``,
      `*BILLED TO:*`,
      `${order.client_name}`,
      order.instagram_username && order.instagram_username !== "-"
        ? `Instagram: ${order.instagram_username}`
        : "",
      ``,
      `*RINCIAN PESANAN:*`,
      `1. ${descriptionText}`,
      `   ${order.quantity} ${unitColumnLabel.toLowerCase()} × ${formatRupiahCompact(order.unit_price)} = ${formatRupiahCompact(mainSubtotal)}`,
      order.include_addon
        ? `2. Add-On Footage Color Grading = ${formatRupiahCompact(order.addon_price)}`
        : "",
      order.use_fast_track ? `• Layanan Prioritas: Fast Track ⚡` : "",
      `────────────────────────`,
      `Subtotal : ${formatRupiahCompact(subtotalAll)}`,
      `Discount : ${formatRupiahCompact(discountAmount)}`,
      `*Total Due: ${formatRupiahCompact(totalDue)}*`,
      `────────────────────────`,
      ``,
      `*PAYMENT DETAILS:*`,
      `Bank    : ${paymentCfg.bank}`,
      `Account : *${paymentCfg.account}*`,
      `Holder  : ${paymentCfg.holder}`,
      paymentCfg.notes ? `Notes   : ${paymentCfg.notes}` : "",
      ``,
      paymentCfg.thankYouNote,
      ``,
      `_Warm Regards,_`,
      `*${paymentCfg.signerName}*`,
      `${paymentCfg.signerRole} — ${studioDisplayName}`,
    ];
    return lines.filter((l) => l !== "").join("\n");
  }, [
    order,
    invoiceNumber,
    issuedDateStr,
    paymentStatus,
    descriptionText,
    unitColumnLabel,
    mainSubtotal,
    subtotalAll,
    discountAmount,
    totalDue,
    paymentCfg,
  ]);

  const persistInvoiceRecord = async (): Promise<ClientOrder | null> => {
    if (!order) return null;
    setSaving(true);
    setError("");

    try {
      try {
        localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(paymentCfg));
      } catch {
        // Ignore storage error
      }

      const issuedAt = order.invoice_issued_at || new Date().toISOString();
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_number:
            invoiceNumber.trim() || buildDefaultInvoiceNumber(order),
          invoice_issued_at: issuedAt,
          client_whatsapp: clientWhatsapp.trim() || null,
          payment_status: paymentStatus,
        }),
      });
      const updated = (await res.json()) as ClientOrder & { error?: string };
      if (!res.ok) {
        throw new Error(updated.error || "Gagal menyimpan invoice.");
      }
      onUpdated(updated);
      return updated;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan invoice."
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleIssueAndSendWhatsApp = async () => {
    if (!order) return;
    const cleanDigits = clientWhatsapp.replace(/\D/g, "");
    if (cleanDigits.length < 9) {
      setError(
        "Masukkan nomor WhatsApp klien yang valid (mis. 081234567890) agar invoice bisa langsung dikirim."
      );
      return;
    }

    const updated = await persistInvoiceRecord();
    if (!updated) return;

    const waUrl = buildWhatsAppUrl(cleanDigits, whatsappInvoiceMessage);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyInvoiceText = async () => {
    if (!order) return;
    await persistInvoiceRecord();
    try {
      await navigator.clipboard.writeText(whatsappInvoiceMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Gagal menyalin teks ke clipboard.");
    }
  };

  const handlePrintPdf = async () => {
    if (!order) return;
    await persistInvoiceRecord();

    const win = window.open("", "_blank", "width=860,height=1050");
    if (!win) {
      setError("Popup diblokir browser. Izinkan popup untuk cetak/simpan PDF.");
      return;
    }

    const origin = window.location.origin;
    const isPaid = paymentStatus === "lunas";
    const badgeBg = isPaid ? "#DCFCE7" : "#FEF3C7";
    const badgeColor = isPaid ? "#166534" : "#92400E";
    const badgeText = isPaid ? "PAID" : "UNPAID";

    const emptyRowsCount = order.include_addon ? 3 : 4;
    const emptyRowsHtml = Array.from({ length: emptyRowsCount })
      .map(
        () =>
          `<tr class="empty-row"><td colspan="5">&nbsp;</td></tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${invoiceNumber} — ${order.client_name}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; }
    body { margin: 0; padding: 20px; background: #f1f5f9; color: #0f172a; }
    .page { max-width: 760px; margin: 0 auto; background: #ffffff; padding: 44px 48px 34px; box-shadow: 0 18px 48px rgba(15,23,42,0.12); }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 18px; border-bottom: 1px solid #e2e8f0; }
    .inv-title { margin: 0; font-size: 46px; font-weight: 900; letter-spacing: -0.03em; line-height: 1; color: #0f172a; }
    .inv-sub { margin: 8px 0 0; font-size: 14px; font-style: italic; color: #64748b; }
    .right-head { text-align: right; min-width: 210px; }
    .status-box { display: inline-block; width: 150px; padding: 14px 16px; text-align: center; background: ${badgeBg}; color: ${badgeColor}; font-size: 13px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
    .meta-table { margin: 12px 0 0 auto; border-collapse: collapse; font-size: 12px; }
    .meta-table td { padding: 2px 0 2px 14px; }
    .meta-label { color: #64748b; text-align: right; }
    .meta-val { font-weight: 700; color: #0f172a; text-align: right; }
    .parties { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding: 22px 0 24px; }
    .micro-label { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #64748b; }
    .client-name { margin: 3px 0 0; font-size: 17px; font-weight: 800; color: #0f172a; }
    .client-sub { margin: 2px 0 0; font-size: 12px; color: #64748b; }
    .issuer-name { margin: 3px 0 0; font-size: 23px; font-weight: 800; letter-spacing: -0.02em; color: #0f172a; }
    .issuer-contact { margin: 4px 0 0; font-size: 11px; color: #64748b; }
    .logo-box { width: 112px; height: 112px; background: #1c1c1c; overflow: hidden; flex-shrink: 0; }
    .logo-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .items { width: 100%; border-collapse: collapse; margin-top: 4px; }
    .items thead tr { background: #f8fafc; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #cbd5e1; }
    .items th { padding: 10px 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #475569; text-align: left; }
    .items td { padding: 12px 10px; font-size: 13px; color: #0f172a; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .items tr.empty-row td { padding: 11px 10px; border-bottom: 1px solid #f1f5f9; }
    .center { text-align: center !important; }
    .right { text-align: right !important; }
    .summary { display: flex; justify-content: space-between; align-items: flex-start; gap: 28px; margin-top: 26px; }
    .pay-left { flex: 1; }
    .sec-head { margin: 0 0 10px; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #334155; }
    .pay-row { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; font-size: 12.5px; }
    .pay-lbl { width: 68px; text-align: right; color: #64748b; }
    .pay-val { color: #0f172a; font-weight: 600; }
    .pay-acc { font-size: 19px; font-weight: 900; letter-spacing: 0.03em; color: #0f172a; }
    .pay-notes { margin-top: 6px; font-size: 11.5px; color: #64748b; }
    .totals-right { width: 280px; }
    .tot-row { display: flex; justify-content: space-between; padding: 6px 10px; font-size: 13px; color: #334155; }
    .tot-row strong { color: #0f172a; }
    .tot-due { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; padding: 9px 12px; background: ${totalBarBg}; border-bottom: 2.5px solid ${totalBarBorder}; }
    .tot-due span { font-size: 13px; font-weight: 800; color: #0f172a; }
    .tot-due strong { font-size: 20px; font-weight: 900; color: #0f172a; }
    .thanks { margin-top: 28px; }
    .thanks-box { padding: 14px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 12px; line-height: 1.65; color: #334155; }
    .sig-wrap { margin-top: 22px; display: flex; justify-content: flex-end; }
    .sig-box { text-align: right; min-width: 190px; }
    .warm { font-size: 12px; font-style: italic; color: #475569; margin-bottom: 4px; }
    .sig-line { border-top: 1px solid #cbd5e1; margin-top: -4px; padding-top: 6px; }
    .sig-name { font-size: 13px; font-weight: 800; color: #0f172a; }
    .sig-role { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    .footer { margin-top: 26px; padding-top: 14px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11.5px; color: #94a3b8; letter-spacing: 0.02em; }
    @media print { body { padding: 0; background: #fff; } .page { box-shadow: none; padding: 12px 14px; } }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div>
        <h1 class="inv-title">INVOICE</h1>
        <p class="inv-sub">Creative &amp; Visual Production</p>
      </div>
      <div class="right-head">
        <div class="status-box">${badgeText}</div>
        <table class="meta-table">
          <tr><td class="meta-label">Invoice No:</td><td class="meta-val">${invoiceNumber}</td></tr>
          <tr><td class="meta-label">Invoice Date:</td><td class="meta-val">${issuedDateStr}</td></tr>
        </table>
      </div>
    </div>

    <div class="parties">
      <div>
        <div class="micro-label">BILLED TO</div>
        <div class="client-name">${order.client_name}</div>
        <div class="client-sub">Client${order.instagram_username && order.instagram_username !== "-" ? ` · ${order.instagram_username}` : ""}</div>

        <div class="micro-label" style="margin-top:12px;">ISSUED BY</div>
        <div class="issuer-name">${studioDisplayName}</div>
        <div class="issuer-contact">${studioContactLine}</div>
      </div>
      <div class="logo-box">
        <img src="${origin}/images/logo/daofeed-avatar.webp" alt="Logo Studio" />
      </div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th class="center" style="width:52px;">NO.</th>
          <th>DESCRIPTION</th>
          <th class="center" style="width:74px;">${unitColumnLabel}</th>
          <th class="right" style="width:110px;">PRICE</th>
          <th class="right" style="width:118px;">TOTAL</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="center">1</td>
          <td>${descriptionText}</td>
          <td class="center">${order.quantity}</td>
          <td class="right">${formatRupiahCompact(order.unit_price)}</td>
          <td class="right">${formatRupiahCompact(mainSubtotal)}</td>
        </tr>
        ${
          order.include_addon
            ? `<tr><td class="center">2</td><td>Add-On Footage Foto Color Grading (Flat Fee)</td><td class="center">1</td><td class="right">${formatRupiahCompact(order.addon_price)}</td><td class="right">${formatRupiahCompact(order.addon_price)}</td></tr>`
            : ""
        }
        ${emptyRowsHtml}
      </tbody>
    </table>

    <div class="summary">
      <div class="pay-left">
        <div class="sec-head">PAYMENT DETAILS</div>
        <div class="pay-row"><span class="pay-lbl">Bank:</span><span class="pay-val" style="font-weight:800;">${paymentCfg.bank}</span></div>
        <div class="pay-row"><span class="pay-lbl">Account:</span><span class="pay-acc">${paymentCfg.account}</span></div>
        <div class="pay-row"><span class="pay-lbl">Holder:</span><span class="pay-val">${paymentCfg.holder}</span></div>
        ${paymentCfg.notes ? `<div class="pay-notes">${paymentCfg.notes}</div>` : ""}
      </div>
      <div class="totals-right">
        <div class="tot-row"><span>Subtotal</span><strong>${formatRupiahCompact(subtotalAll)}</strong></div>
        <div class="tot-row"><span>Discount</span><strong>${formatRupiahCompact(discountAmount)}</strong></div>
        <div class="tot-due"><span>Total Due</span><strong>${formatRupiahCompact(totalDue)}</strong></div>
      </div>
    </div>

    <div class="thanks">
      <div class="sec-head">CATATAN &amp; UCAPAN TERIMA KASIH</div>
      <div class="thanks-box">${paymentCfg.thankYouNote.replace(/\n/g, "<br/>")}</div>
    </div>

    <div class="sig-wrap">
      <div class="sig-box">
        <div class="warm">Warm Regards,</div>
        <svg viewBox="0 0 220 90" fill="none" xmlns="http://www.w3.org/2000/svg" width="144" height="56" style="display:inline-block;">
          <path d="M36 14 C41 36, 48 64, 58 84 M38 24 C56 18, 79 25, 76 42 C73 54, 49 62, 24 68 C45 58, 72 47, 94 45 C101 44, 102 52, 96 55 C90 58, 86 52, 92 47 M108 32 C107 42, 106 50, 108 55 C112 56, 118 44, 124 34 C122 44, 121 53, 126 54 C132 55, 138 44, 143 38 C142 46, 143 53, 149 52 C156 51, 163 36, 168 20 C165 36, 163 49, 168 51 C174 52, 181 36, 186 24 C184 37, 184 48, 194 49" stroke="#0F172A" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M44 57 C78 52, 128 48, 176 46" stroke="#0F172A" stroke-width="1.9" stroke-linecap="round" opacity="0.75"/>
        </svg>
        <div class="sig-line">
          <div class="sig-name">${paymentCfg.signerName}</div>
          <div class="sig-role">${paymentCfg.signerRole}</div>
        </div>
      </div>
    </div>

    <div class="footer">
      Transform Your Moments into Inspiring Digital Memories. &nbsp;—&nbsp; 2K26 &nbsp;—&nbsp; DAO
    </div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  if (!order) return null;

  const isPaid = paymentStatus === "lunas";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-2.5 backdrop-blur-md sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-modal relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-[30px]">
        {/* Top Modal Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] bg-white/75 px-5 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#1E1E20]/85 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: themeColor }}
            >
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#1D1D1F] dark:text-white sm:text-base">
                Terbitkan Invoice · {order.client_name}
              </h2>
              <p className="text-[11px] text-[#6E6E73] dark:text-zinc-400">
                Highlight Total Due otomatis menyesuaikan warna tema website (
                {themeColor.toUpperCase()})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditor((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/12 dark:bg-[#242426] dark:text-zinc-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{showEditor ? "Sembunyikan Edit" : "Edit Detail"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal invoice"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-[#F5F5F7] text-[#1D1D1F] transition-colors hover:bg-black/10 dark:border-white/12 dark:bg-white/10 dark:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body: Collapsible Editor + Exact A4 White Invoice Preview */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          {/* Quick Editor Panel */}
          {showEditor && (
            <div className="rounded-2xl border border-black/[0.08] bg-white/80 p-4 dark:border-white/10 dark:bg-[#222224]/90">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    WhatsApp Klien Tujuan
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B]" />
                    <input
                      type="tel"
                      value={clientWhatsapp}
                      onChange={(e) => {
                        setClientWhatsapp(e.target.value);
                        setError("");
                      }}
                      placeholder="081234567890"
                      className="w-full rounded-xl border border-black/10 bg-white py-2 pl-8 pr-3 text-xs font-semibold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Nomor Invoice
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 font-mono text-xs font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Status Pembayaran
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(
                        e.target.value as "belum_bayar" | "lunas"
                      )
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  >
                    <option value="belum_bayar">UNPAID (Belum Lunas)</option>
                    <option value="lunas">PAID (Lunas)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Discount (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={discountAmount}
                    onChange={(e) =>
                      setDiscountAmount(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Bank
                  </label>
                  <input
                    type="text"
                    value={paymentCfg.bank}
                    onChange={(e) =>
                      setPaymentCfg((p) => ({ ...p, bank: e.target.value }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Nomor Rekening
                  </label>
                  <input
                    type="text"
                    value={paymentCfg.account}
                    onChange={(e) =>
                      setPaymentCfg((p) => ({ ...p, account: e.target.value }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 font-mono text-xs font-bold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Atas Nama (Holder)
                  </label>
                  <input
                    type="text"
                    value={paymentCfg.holder}
                    onChange={(e) =>
                      setPaymentCfg((p) => ({ ...p, holder: e.target.value }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Payment Notes (Opsional)
                  </label>
                  <input
                    type="text"
                    value={paymentCfg.notes}
                    onChange={(e) =>
                      setPaymentCfg((p) => ({ ...p, notes: e.target.value }))
                    }
                    placeholder="Catatan pembayaran tambahan..."
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#6E6E73] dark:text-zinc-300">
                    Catatan &amp; Ucapan Terima Kasih
                  </label>
                  <input
                    type="text"
                    value={paymentCfg.thankYouNote}
                    onChange={(e) =>
                      setPaymentCfg((p) => ({
                        ...p,
                        thankYouNote: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-[#1D1D1F] outline-none dark:border-white/12 dark:bg-[#1C1C1C] dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* EXACT 1:1 STUDIO WHITE PAPER INVOICE PREVIEW */}
          <div className="mx-auto max-w-[740px] rounded-lg bg-white p-6 text-[#0F172A] shadow-xl ring-1 ring-black/10 sm:p-10">
            {/* Row 1: INVOICE Title + UNPAID/PAID Stamp & Meta */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
              <div>
                <h1 className="text-4xl font-black leading-none tracking-[-0.03em] text-[#0F172A] sm:text-5xl">
                  INVOICE
                </h1>
                <p className="mt-2 text-sm italic text-[#64748B]">
                  Creative &amp; Visual Production
                </p>
              </div>

              <div className="text-right">
                <div
                  className="ml-auto inline-flex w-[144px] items-center justify-center py-3.5 text-xs font-extrabold uppercase tracking-[0.08em]"
                  style={{
                    backgroundColor: isPaid ? "#DCFCE7" : "#FEF3C7",
                    color: isPaid ? "#166534" : "#92400E",
                  }}
                >
                  {isPaid ? "PAID" : "UNPAID"}
                </div>
                <div className="mt-3 space-y-0.5 text-xs">
                  <div className="flex items-center justify-end gap-4">
                    <span className="text-[#64748B]">Invoice No:</span>
                    <span className="font-bold text-[#0F172A]">
                      {invoiceNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-4">
                    <span className="text-[#64748B]">Invoice Date:</span>
                    <span className="font-bold text-[#0F172A]">
                      {issuedDateStr}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: BILLED TO + ISSUED BY & Square Black Studio Logo */}
            <div className="flex items-start justify-between gap-5 py-6">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  BILLED TO
                </p>
                <p className="mt-0.5 text-base font-extrabold text-[#0F172A]">
                  {order.client_name}
                </p>
                <p className="text-xs text-[#64748B]">
                  Client
                  {order.instagram_username && order.instagram_username !== "-"
                    ? ` · ${order.instagram_username}`
                    : ""}
                </p>

                <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  ISSUED BY
                </p>
                <p className="mt-0.5 text-xl font-extrabold tracking-tight text-[#0F172A] sm:text-2xl">
                  {studioDisplayName}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  {studioContactLine}
                </p>
              </div>

              <div className="h-24 w-24 shrink-0 overflow-hidden bg-[#1C1C1C] sm:h-28 sm:w-28">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo/daofeed-avatar.webp"
                  alt="Logo Studio"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Row 3: Clean Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-y border-[#CBD5E1] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.06em] text-[#475569]">
                    <th className="w-12 px-2.5 py-2.5 text-center">NO.</th>
                    <th className="px-2.5 py-2.5">DESCRIPTION</th>
                    <th className="w-16 px-2.5 py-2.5 text-center">
                      {unitColumnLabel}
                    </th>
                    <th className="w-24 px-2.5 py-2.5 text-right">PRICE</th>
                    <th className="w-28 px-2.5 py-2.5 text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-[#E2E8F0]">
                    <td className="px-2.5 py-3 text-center">1</td>
                    <td className="px-2.5 py-3 leading-snug">
                      {descriptionText}
                    </td>
                    <td className="px-2.5 py-3 text-center">
                      {order.quantity}
                    </td>
                    <td className="px-2.5 py-3 text-right">
                      {formatRupiahCompact(order.unit_price)}
                    </td>
                    <td className="px-2.5 py-3 text-right font-medium">
                      {formatRupiahCompact(mainSubtotal)}
                    </td>
                  </tr>
                  {order.include_addon && (
                    <tr className="border-b border-[#E2E8F0]">
                      <td className="px-2.5 py-3 text-center">2</td>
                      <td className="px-2.5 py-3">
                        Add-On Footage Foto Color Grading (Flat Fee)
                      </td>
                      <td className="px-2.5 py-3 text-center">1</td>
                      <td className="px-2.5 py-3 text-right">
                        {formatRupiahCompact(order.addon_price)}
                      </td>
                      <td className="px-2.5 py-3 text-right font-medium">
                        {formatRupiahCompact(order.addon_price)}
                      </td>
                    </tr>
                  )}
                  {Array.from({ length: order.include_addon ? 3 : 4 }).map(
                    (_, i) => (
                      <tr
                        key={`empty-row-${i}`}
                        className="border-b border-[#F1F5F9]"
                      >
                        <td colSpan={5} className="py-2.5">
                          &nbsp;
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            {/* Row 4: PAYMENT DETAILS (Left) & Subtotal / Discount / Theme-Tinted Total Due (Right) */}
            <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
              <div className="flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#334155]">
                  PAYMENT DETAILS
                </p>
                <div className="mt-2.5 space-y-1.5 text-xs">
                  <div className="flex items-baseline gap-2.5">
                    <span className="w-16 text-right text-[#64748B]">Bank:</span>
                    <span className="font-extrabold text-[#0F172A]">
                      {paymentCfg.bank}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="w-16 text-right text-[#64748B]">
                      Account:
                    </span>
                    <span className="text-lg font-black tracking-wide text-[#0F172A]">
                      {paymentCfg.account}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="w-16 text-right text-[#64748B]">
                      Holder:
                    </span>
                    <span className="font-semibold text-[#0F172A]">
                      {paymentCfg.holder}
                    </span>
                  </div>
                  {paymentCfg.notes && (
                    <p className="pt-1 text-[11px] text-[#64748B]">
                      {paymentCfg.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-64">
                <div className="flex items-center justify-between px-2.5 py-1.5 text-xs text-[#334155]">
                  <span>Subtotal</span>
                  <span className="font-bold text-[#0F172A]">
                    {formatRupiahCompact(subtotalAll)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 text-xs text-[#334155]">
                  <span>Discount</span>
                  <span className="font-bold text-[#0F172A]">
                    {formatRupiahCompact(discountAmount)}
                  </span>
                </div>
                {/* Dynamic Theme-Colored Total Due Bar (replaces lime green with active website theme color) */}
                <div
                  className="mt-2 flex items-center justify-between px-3 py-2"
                  style={{
                    backgroundColor: totalBarBg,
                    borderBottom: `2.5px solid ${totalBarBorder}`,
                    boxShadow: `inset 0 0 0 1px ${hexToRgba(themeColor, 0.2)}`,
                  }}
                >
                  <span className="text-xs font-extrabold text-[#0F172A]">
                    Total Due
                  </span>
                  <span className="text-lg font-black text-[#0F172A]">
                    {formatRupiahCompact(totalDue)}
                  </span>
                </div>
              </div>
            </div>

            {/* Row 5: CATATAN & UCAPAN TERIMA KASIH */}
            <div className="mt-7">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#334155]">
                CATATAN &amp; UCAPAN TERIMA KASIH
              </p>
              <div className="mt-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[11.5px] leading-relaxed text-[#334155]">
                {paymentCfg.thankYouNote}
              </div>
            </div>

            {/* Row 6: Warm Regards + Signature */}
            <div className="mt-5 flex justify-end">
              <div className="min-w-[180px] text-right">
                <p className="text-xs italic text-[#475569]">Warm Regards,</p>
                <div className="flex justify-end">
                  <SignatureSvg className="-mb-1 h-14 w-36" />
                </div>
                <div className="border-t border-[#CBD5E1] pt-1.5">
                  <p className="text-xs font-extrabold text-[#0F172A]">
                    {paymentCfg.signerName}
                  </p>
                  <p className="text-[10.5px] text-[#64748B]">
                    {paymentCfg.signerRole}
                  </p>
                </div>
              </div>
            </div>

            {/* Row 7: Editorial Footer */}
            <div className="mt-6 border-t border-[#E2E8F0] pt-3.5 text-center text-[11px] tracking-wide text-[#94A3B8]">
              Transform Your Moments into Inspiring Digital Memories.
              &nbsp;—&nbsp; 2K26 &nbsp;—&nbsp; DAO
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-black/[0.06] bg-white/75 px-5 py-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#1E1E20]/85 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/12 dark:bg-[#242426] dark:text-zinc-100 dark:hover:bg-white/10"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / Simpan PDF</span>
            </button>

            <button
              type="button"
              onClick={handleCopyInvoiceText}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2.5 text-xs font-bold text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] dark:border-white/12 dark:bg-[#242426] dark:text-zinc-100 dark:hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin Teks</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleIssueAndSendWhatsApp}
            disabled={saving}
            className="liquid-glass-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>Terbitkan &amp; Kirim ke WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}
