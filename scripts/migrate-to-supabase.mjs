#!/usr/bin/env node
/**
 * Migrasi data lokal (data/store.json + data/uploads) ke Supabase.
 *
 * Pemakaian:
 *   1. Isi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local
 *   2. Pastikan supabase/schema.sql sudah dijalankan dan user Admin sudah dibuat di Auth
 *   3. Jalankan:
 *        SUPABASE_ADMIN_EMAIL=email@kamu.com SUPABASE_ADMIN_PASSWORD=passwordmu \
 *          node scripts/migrate-to-supabase.mjs
 *      Tambahkan --dry-run untuk simulasi tanpa mengirim data.
 *
 * Aman dijalankan berulang kali: portofolio di-upsert berdasarkan slug,
 * gambar di-upload dengan x-upsert, testimoni yang sudah ada dilewati.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRY_RUN = process.argv.includes("--dry-run");
const BUCKET = "portfolio-images";

const MIME = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith("#")) continue;
    const value = m[2].replace(/^['"]|['"]$/g, "");
    if (!(m[1] in process.env)) process.env[m[1]] = value;
  }
}

loadEnvFile(path.join(ROOT, ".env.local"));
loadEnvFile(path.join(ROOT, ".env"));

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const ADMIN_EMAIL = process.env.SUPABASE_ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.SUPABASE_ADMIN_PASSWORD || "";

function fail(message) {
  console.error(`\nGAGAL: ${message}\n`);
  process.exit(1);
}

if (!SUPABASE_URL.startsWith("http") || SUPABASE_URL.includes("your-project-id")) {
  fail("NEXT_PUBLIC_SUPABASE_URL belum diisi di .env.local");
}
if (!ANON_KEY || ANON_KEY.includes("your-supabase-anon-key")) {
  fail("NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local");
}
if (!DRY_RUN && (!ADMIN_EMAIL || !ADMIN_PASSWORD)) {
  fail("Isi SUPABASE_ADMIN_EMAIL dan SUPABASE_ADMIN_PASSWORD (user Admin dari Supabase Auth).");
}

const store = JSON.parse(
  fs.readFileSync(path.join(ROOT, "data", "store.json"), "utf8")
);
const uploadsDir = path.join(ROOT, "data", "uploads");

let accessToken = ANON_KEY;

async function signIn() {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    fail(
      `Login Supabase gagal (${res.status}): ${json.error_description || json.msg || "cek email/password Admin dan pastikan 'Confirm email' dimatikan."}`
    );
  }
  accessToken = json.access_token;
  console.log(`Login Supabase berhasil sebagai ${ADMIN_EMAIL}`);
}

function authHeaders(extra = {}) {
  return {
    apikey: ANON_KEY,
    Authorization: `Bearer ${accessToken}`,
    ...extra,
  };
}

const uploadCache = new Map();

async function resolveImage(url) {
  if (typeof url !== "string" || !url) return url;
  if (!url.startsWith("/api/media/")) return url;
  if (uploadCache.has(url)) return uploadCache.get(url);

  const rel = url.replace("/api/media/", "");
  const localFile = path.join(uploadsDir, ...rel.split("/"));
  if (!fs.existsSync(localFile)) {
    console.warn(`  ! File tidak ditemukan, dilewati: ${rel}`);
    return url;
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${rel}`;
  if (DRY_RUN) {
    uploadCache.set(url, publicUrl);
    return publicUrl;
  }

  const body = fs.readFileSync(localFile);
  const ext = path.extname(localFile).toLowerCase();
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${rel}`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": MIME[ext] || "application/octet-stream",
      "x-upsert": "true",
      "Cache-Control": "max-age=31536000",
    }),
    body,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    fail(`Upload gambar ${rel} gagal (${res.status}): ${text.slice(0, 200)}`);
  }
  uploadCache.set(url, publicUrl);
  return publicUrl;
}

async function migratePortfolios() {
  console.log(`\nPortofolio: ${store.portfolios.length} item`);
  let done = 0;
  for (const p of store.portfolios) {
    const slides = [];
    for (const s of p.slides || []) slides.push(await resolveImage(s));
    const cover = await resolveImage(p.cover_image || (p.slides || [])[0]);

    const row = {
      title: p.title,
      slug: p.slug,
      category: p.category,
      media_type: p.media_type === "instastory" ? "instastory" : "feed",
      design_concept: p.design_concept || null,
      caption: p.caption || "",
      cover_image: cover,
      slides,
      slide_count: slides.length || p.slide_count || 1,
      instagram_url: p.instagram_url || null,
      status: p.status === "draft" ? "draft" : "published",
      is_featured_hero: Boolean(p.is_featured_hero),
      is_featured_autoplay: Boolean(p.is_featured_autoplay),
      likes_count: Number.isFinite(p.likes_count) ? p.likes_count : 0,
      posted_at: p.posted_at,
      created_at: p.created_at,
    };

    if (!DRY_RUN) {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/portfolios?on_conflict=slug`,
        {
          method: "POST",
          headers: authHeaders({
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=minimal",
          }),
          body: JSON.stringify(row),
        }
      );
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        fail(`Simpan portofolio "${p.title}" gagal (${res.status}): ${text.slice(0, 300)}`);
      }
    }
    done += 1;
    console.log(`  [${done}/${store.portfolios.length}] ${p.title} (${slides.length} slide)`);
  }
}

async function migrateTestimonials() {
  const list = store.testimonials || [];
  console.log(`\nTestimoni: ${list.length} item`);
  if (DRY_RUN) return;

  const existingRes = await fetch(
    `${SUPABASE_URL}/rest/v1/testimonials?select=client_name,content`,
    { headers: authHeaders() }
  );
  const existing = existingRes.ok ? await existingRes.json() : [];
  const seen = new Set(existing.map((t) => `${t.client_name}|${t.content}`));

  for (const t of list) {
    if (seen.has(`${t.client_name}|${t.content}`)) {
      console.log(`  - sudah ada: ${t.client_name}`);
      continue;
    }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/testimonials`, {
      method: "POST",
      headers: authHeaders({
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({
        client_name: t.client_name,
        client_handle: t.client_handle || null,
        role_or_category: t.role_or_category || null,
        content: t.content,
        chat_reply: t.chat_reply || null,
        chat_time: t.chat_time || null,
        rating: t.rating || 5,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.warn(`  ! Testimoni ${t.client_name} gagal (${res.status}): ${text.slice(0, 160)}`);
    } else {
      console.log(`  + ${t.client_name}`);
    }
  }
}

async function migrateSettings() {
  const s = store.settings;
  if (!s) return;
  console.log("\nPengaturan situs: 1 baris");
  if (DRY_RUN) return;

  const keys = [
    "brand_name", "studio_subtitle", "tagline", "accent_color", "dark_neon_color",
    "whatsapp_number", "instagram_handle", "instagram_url", "bio_site_url",
    "tiktok_url", "email", "company_name", "address", "postal_code",
    "operating_hours", "price_tier_1_5", "price_tier_6_10", "price_tier_11_15",
    "price_tier_16_20", "price_instastory", "price_addon_footage",
    "profile_image", "about_title", "about_description", "vision", "mission",
  ];
  const row = { id: 1 };
  for (const k of keys) if (s[k] !== undefined && s[k] !== null) row[k] = s[k];

  const res = await fetch(`${SUPABASE_URL}/rest/v1/settings?on_conflict=id`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    }),
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.warn(`  ! Pengaturan gagal (${res.status}): ${text.slice(0, 200)}`);
  } else {
    console.log("  + tersimpan");
  }
}

console.log(DRY_RUN ? "MODE SIMULASI (dry-run), tidak ada data dikirim." : "Memulai migrasi ke Supabase...");
if (!DRY_RUN) await signIn();
await migratePortfolios();
await migrateTestimonials();
await migrateSettings();
console.log(
  `\nSelesai. ${uploadCache.size} gambar ${DRY_RUN ? "akan diupload" : "diupload"} ke bucket "${BUCKET}".\n`
);
