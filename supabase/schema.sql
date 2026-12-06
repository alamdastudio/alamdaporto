-- ============================================================================
-- DaoFeed (Daooo | Aesthetic Visuals Studio - PT Alamda Creactive Studio)
-- Supabase Database Schema, RLS Policies, Storage & Seed Data
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Ekstensi UUID
create extension if not exists "pgcrypto";

-- 2. Tabel PORTFOLIOS
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  category text not null check (category in (
    'Pendakian Gunung',
    'Wedding / Pre-wedding',
    'Graduation / Wisuda',
    'Canyoning / Outdoor',
    'Event / Acara',
    'Other (Lainnya)'
  )),
  media_type text not null default 'feed' check (media_type in ('feed', 'instastory')),
  design_concept text default 'Seamless Carousel Aesthetic (Nyambung & Rapi)',
  caption text not null default '',
  cover_image text not null,
  slides jsonb not null default '[]'::jsonb,
  slide_count integer not null default 3 check (slide_count >= 1),
  instagram_url text,
  status text not null default 'published' check (status in ('published', 'draft')),
  is_featured_hero boolean not null default false,
  likes_count integer not null default 0 check (likes_count >= 0),
  posted_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolios add column if not exists media_type text not null default 'feed' check (media_type in ('feed', 'instastory'));
alter table public.portfolios add column if not exists design_concept text default 'Seamless Carousel Aesthetic (Nyambung & Rapi)';
alter table public.portfolios add column if not exists likes_count integer not null default 0;
alter table public.portfolios add column if not exists is_featured_autoplay boolean not null default false;

-- 2e. Tabel MEMBER_SHOWCASES (Galeri Khusus Member Area — Terpisah dari Portofolio Utama Studio)
create table if not exists public.member_showcases (
  id uuid primary key default gen_random_uuid(),
  member_id text not null,
  member_name text not null,
  member_handle text not null default '',
  member_avatar text,
  member_code text not null default '',
  order_code text not null,
  title text not null,
  category text not null default 'Pendakian Gunung',
  media_type text not null default 'feed' check (media_type in ('feed', 'instastory')),
  caption text not null default '',
  cover_image text not null,
  slides jsonb not null default '[]'::jsonb,
  slide_count integer not null default 1 check (slide_count >= 1),
  instagram_url text,
  likes_count integer not null default 0 check (likes_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_member_showcases_created on public.member_showcases (created_at desc);
create index if not exists idx_member_showcases_member on public.member_showcases (member_id);

-- 2f. Tabel MEMBER_SHOWCASE_COMMENTS (Komentar ala Instagram di Member Area)
create table if not exists public.member_showcase_comments (
  id uuid primary key default gen_random_uuid(),
  showcase_id text not null,
  member_id text,
  author_name text not null,
  author_handle text,
  author_avatar text,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_mshow_comments_post on public.member_showcase_comments (showcase_id, created_at asc);

-- 2b. Tabel PORTFOLIO_COMMENTS (Fitur Komentar Pengunjung seperti Instagram)
create table if not exists public.portfolio_comments (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  author_name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_portfolio on public.portfolio_comments (portfolio_id, created_at desc);

alter table public.portfolio_comments enable row level security;

drop policy if exists "Publik baca komentar" on public.portfolio_comments;
create policy "Publik baca komentar"
  on public.portfolio_comments for select
  using (true);

drop policy if exists "Publik kirim komentar" on public.portfolio_comments;
create policy "Publik kirim komentar"
  on public.portfolio_comments for insert
  with check (char_length(trim(author_name)) > 0 and char_length(trim(content)) > 0);

drop policy if exists "Admin hapus komentar" on public.portfolio_comments;
create policy "Admin hapus komentar"
  on public.portfolio_comments for delete
  to authenticated
  using (true);

-- 2c. Tabel CLIENT_ORDERS (Database Klien & Pesanan — Hanya Admin dapat membaca & mengelola)
create table if not exists public.client_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  client_name text not null,
  instagram_username text not null,
  tiktok_username text,
  moment_category text not null,
  moment_details jsonb not null default '{}'::jsonb,
  design_concept text not null default '',
  service_type text not null default 'feed' check (service_type in ('feed', 'instastory')),
  quantity integer not null default 5 check (quantity >= 1),
  unit_price integer not null default 15000,
  include_addon boolean not null default false,
  addon_price integer not null default 0,
  use_fast_track boolean not null default false,
  estimated_total integer not null default 0,
  drive_link text,
  notes text,
  status text not null default 'baru' check (status in (
    'baru',
    'diproses',
    'revisi',
    'acc_menunggu_bayar',
    'selesai',
    'dibatalkan'
  )),
  admin_notes text,
  member_id text,
  points_earned integer not null default 0,
  points_awarded boolean not null default false,
  voucher_code text,
  voucher_title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.client_orders add column if not exists member_id text;
alter table public.client_orders add column if not exists points_earned integer not null default 0;
alter table public.client_orders add column if not exists points_awarded boolean not null default false;
alter table public.client_orders add column if not exists voucher_code text;
alter table public.client_orders add column if not exists voucher_title text;

-- 2d. Tabel MEMBERS & POINT_TRANSACTIONS (DaoFeed Member Club & Sistem Poin Loyalitas)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  member_code text unique not null,
  full_name text not null,
  email text unique not null,
  instagram_username text not null default '',
  tiktok_username text,
  whatsapp_number text,
  bio text,
  avatar_url text,
  auth_provider text not null default 'email' check (auth_provider in ('email', 'google')),
  google_sub text,
  password_hash text not null,
  points_balance integer not null default 20 check (points_balance >= 0),
  lifetime_points integer not null default 20 check (lifetime_points >= 0),
  vouchers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.members add column if not exists bio text;
alter table public.members add column if not exists avatar_url text;
alter table public.members add column if not exists auth_provider text not null default 'email';
alter table public.members add column if not exists google_sub text;

create table if not exists public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  type text not null check (type in ('earn', 'redeem', 'bonus', 'adjust')),
  points integer not null,
  description text not null,
  order_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_point_tx_member on public.point_transactions (member_id, created_at desc);

create index if not exists idx_client_orders_created on public.client_orders (created_at desc);
create index if not exists idx_client_orders_status on public.client_orders (status);

alter table public.client_orders enable row level security;

drop policy if exists "Publik kirim order klien" on public.client_orders;
create policy "Publik kirim order klien"
  on public.client_orders for insert
  with check (char_length(trim(client_name)) > 0 and char_length(trim(instagram_username)) > 0);

drop policy if exists "Admin baca order klien" on public.client_orders;
create policy "Admin baca order klien"
  on public.client_orders for select
  to authenticated
  using (true);

drop policy if exists "Admin ubah order klien" on public.client_orders;
create policy "Admin ubah order klien"
  on public.client_orders for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin hapus order klien" on public.client_orders;
create policy "Admin hapus order klien"
  on public.client_orders for delete
  to authenticated
  using (true);

-- Migrasi aman constraint kategori agar mendukung seluruh 19 tema desain baru
alter table public.portfolios drop constraint if exists portfolios_category_check;
update public.portfolios set category = 'Pendakian Gunung' where category = 'Gunung';
update public.portfolios set category = 'Canyoneering' where category in ('Travel', 'Canyoning / Outdoor');
update public.portfolios set category = 'Wedding' where category = 'Wedding / Pre-wedding';
update public.portfolios set category = 'Wisuda' where category = 'Graduation / Wisuda';
update public.portfolios set category = 'Konser & Event' where category in ('Event / Acara');
update public.portfolios set category = 'Ngopi & Kafe' where category = 'Cafe';
update public.portfolios set category = 'Lainnya' where category in ('Produk', 'Other (Lainnya)', 'Others');

create index if not exists idx_portfolios_status_created on public.portfolios (status, created_at desc);
create index if not exists idx_portfolios_category on public.portfolios (category);

-- 3. Tabel TESTIMONIALS
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  client_handle text,
  role_or_category text,
  content text not null,
  chat_reply text,
  chat_time text default '14:20',
  screenshot_url text,
  rating integer not null default 5 check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

-- 4. Tabel SETTINGS (Single-row konfigurasi situs & profil bisnis resmi)
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'DaoFeed',
  studio_subtitle text not null default 'Daooo | Aesthetic Visuals Studio',
  tagline text not null default 'Turning your mountain memories into aesthetic digital masterpieces.',
  accent_color text not null default '#0071E3',
  whatsapp_number text not null default '6285855179986',
  instagram_handle text not null default '@daofeed.in',
  instagram_url text not null default 'https://instagram.com/daofeed.in',
  bio_site_url text not null default 'https://bio.site/daofeed.in',
  tiktok_url text not null default 'https://tiktok.com/@daofeed.in',
  email text not null default 'alamda.studio@gmail.com',
  company_name text not null default 'PT Alamda Creactive Studio',
  address text not null default 'Jl. Godean No.39, RT.4/RW.17, Nogosaren, Nogotirto, Kec. Gamping, Kabupaten Sleman, Daerah Istimewa Yogyakarta',
  postal_code text not null default '55592',
  operating_hours text not null default 'Buka Setiap Hari 09.00 - 21.00 WIB. Order di atas jam 21.00 diproses besok pagi.',
  price_tier_1_5 integer not null default 15000,
  price_tier_6_10 integer not null default 14000,
  price_tier_11_15 integer not null default 13000,
  price_tier_16_20 integer not null default 12000,
  price_instastory integer not null default 15000,
  price_addon_footage integer not null default 15000,
  profile_image text not null default '/images/daofeed-profile.webp',
  about_title text not null default 'Daooo | Aesthetic Visuals Studio',
  about_description text not null default 'Daooo | Aesthetic Visuals Studio adalah studio kreatif yang berfokus pada Jasa Desain Feed & Carousel Premium, khususnya untuk konten pendakian gunung dan petualangan luar ruang. Kami membantu para pendaki, komunitas petualang, dan brand outdoor untuk mendokumentasikan perjalanan mereka ke dalam bentuk visual yang artistik, informatif, dan berkelas.',
  vision text not null default 'Menjadi partner kreatif utama dalam mentransformasi dokumentasi perjalanan gunung menjadi karya seni digital yang inspiratif.',
  mission text not null default 'Memberikan solusi desain dengan tipografi modern, layout seamless, dan palet warna alam yang mampu meningkatkan engagement serta estetika profil media sosial klien.',
  updated_at timestamptz not null default now()
);

-- Migrasi aman bila tabel settings sudah dibuat sebelumnya
alter table public.settings add column if not exists studio_subtitle text not null default 'Daooo | Aesthetic Visuals Studio';
alter table public.settings add column if not exists tagline text not null default 'Turning your mountain memories into aesthetic digital masterpieces.';
alter table public.settings add column if not exists instagram_handle text not null default '@daofeed.in';
alter table public.settings add column if not exists bio_site_url text not null default 'https://bio.site/daofeed.in';
alter table public.settings add column if not exists email text not null default 'alamda.studio@gmail.com';
alter table public.settings add column if not exists company_name text not null default 'PT Alamda Creactive Studio';
alter table public.settings add column if not exists address text not null default 'Jl. Godean No.39, RT.4/RW.17, Nogosaren, Nogotirto, Kec. Gamping, Kabupaten Sleman, Daerah Istimewa Yogyakarta';
alter table public.settings add column if not exists postal_code text not null default '55592';
alter table public.settings add column if not exists vision text not null default 'Menjadi partner kreatif utama dalam mentransformasi dokumentasi perjalanan gunung menjadi karya seni digital yang inspiratif.';
alter table public.settings add column if not exists mission text not null default 'Memberikan solusi desain dengan tipografi modern, layout seamless, dan palet warna alam yang mampu meningkatkan engagement serta estetika profil media sosial klien.';
alter table public.settings add column if not exists price_tier_1_5 integer not null default 15000;
alter table public.settings add column if not exists price_tier_6_10 integer not null default 14000;
alter table public.settings add column if not exists price_tier_11_15 integer not null default 13000;
alter table public.settings add column if not exists price_tier_16_20 integer not null default 12000;
alter table public.settings add column if not exists price_instastory integer not null default 15000;
alter table public.settings add column if not exists price_addon_footage integer not null default 15000;
alter table public.settings add column if not exists dark_neon_color text not null default '#A855F7';

-- Trigger auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_portfolios_updated_at on public.portfolios;
create trigger set_portfolios_updated_at
  before update on public.portfolios
  for each row execute function public.handle_updated_at();

drop trigger if exists set_settings_updated_at on public.settings;
create trigger set_settings_updated_at
  before update on public.settings
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. Row Level Security (RLS)
-- ============================================================================
alter table public.portfolios enable row level security;
alter table public.testimonials enable row level security;
alter table public.settings enable row level security;

drop policy if exists "Publik baca portfolio published" on public.portfolios;
create policy "Publik baca portfolio published"
  on public.portfolios for select
  using (status = 'published');

drop policy if exists "Admin baca semua portfolio" on public.portfolios;
create policy "Admin baca semua portfolio"
  on public.portfolios for select
  to authenticated
  using (true);

drop policy if exists "Admin tambah portfolio" on public.portfolios;
create policy "Admin tambah portfolio"
  on public.portfolios for insert
  to authenticated
  with check (true);

drop policy if exists "Admin edit portfolio" on public.portfolios;
create policy "Admin edit portfolio"
  on public.portfolios for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin hapus portfolio" on public.portfolios;
create policy "Admin hapus portfolio"
  on public.portfolios for delete
  to authenticated
  using (true);

drop policy if exists "Publik baca testimoni" on public.testimonials;
create policy "Publik baca testimoni"
  on public.testimonials for select
  using (true);

drop policy if exists "Admin kelola testimoni" on public.testimonials;
create policy "Admin kelola testimoni"
  on public.testimonials for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Publik baca settings" on public.settings;
create policy "Publik baca settings"
  on public.settings for select
  using (true);

drop policy if exists "Admin ubah settings" on public.settings;
create policy "Admin ubah settings"
  on public.settings for all
  to authenticated
  using (true)
  with check (true);

-- ============================================================================
-- 6. Supabase Storage Bucket: portfolio-images
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-images',
  'portfolio-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Publik lihat gambar portfolio" on storage.objects;
create policy "Publik lihat gambar portfolio"
  on storage.objects for select
  using (bucket_id = 'portfolio-images');

drop policy if exists "Admin upload gambar portfolio" on storage.objects;
create policy "Admin upload gambar portfolio"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-images');

drop policy if exists "Admin update gambar portfolio" on storage.objects;
create policy "Admin update gambar portfolio"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'portfolio-images');

drop policy if exists "Admin hapus gambar portfolio" on storage.objects;
create policy "Admin hapus gambar portfolio"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-images');

-- ============================================================================
-- 7. Seed Data Awal (Profil Bisnis Resmi, 6 Contoh Portfolio, Testimoni)
-- ============================================================================
insert into public.settings (id)
values (1)
on conflict (id) do update set
  studio_subtitle = excluded.studio_subtitle,
  tagline = excluded.tagline,
  whatsapp_number = excluded.whatsapp_number,
  instagram_handle = excluded.instagram_handle,
  instagram_url = excluded.instagram_url,
  bio_site_url = excluded.bio_site_url,
  email = excluded.email,
  company_name = excluded.company_name,
  address = excluded.address,
  postal_code = excluded.postal_code,
  about_title = excluded.about_title,
  about_description = excluded.about_description,
  vision = excluded.vision,
  mission = excluded.mission,
  price_tier_1_5 = excluded.price_tier_1_5,
  price_tier_6_10 = excluded.price_tier_6_10,
  price_tier_11_15 = excluded.price_tier_11_15,
  price_tier_16_20 = excluded.price_tier_16_20,
  price_instastory = excluded.price_instastory,
  price_addon_footage = excluded.price_addon_footage;

insert into public.portfolios (
  title, slug, category, media_type, caption, cover_image, slides, slide_count, instagram_url, status, is_featured_hero, posted_at
) values
(
  'Golden Hour di Puncak Rinjani 3.726 MDPL',
  'golden-hour-puncak-rinjani',
  'Pendakian Gunung',
  'feed',
  'Premium Mountain Carousel — Panorama sunrise megah di bibir kawah Rinjani, dipotong presisi 6 slide 1080x1440 biar transisi danau Segara Anak sampai lautan awannya nyambung tanpa putus. Dilengkapi storytelling jalur & elevasi!',
  '/images/portfolios/rinjani/slide-1.webp',
  '["/images/portfolios/rinjani/slide-1.webp","/images/portfolios/rinjani/slide-2.webp","/images/portfolios/rinjani/slide-3.webp","/images/portfolios/rinjani/slide-4.webp","/images/portfolios/rinjani/slide-5.webp","/images/portfolios/rinjani/slide-6.webp"]'::jsonb,
  6,
  'https://instagram.com/daofeed.in',
  'published',
  true,
  '2026-11-20'
),
(
  'Summit Recap Mt. Rinjani — Instastory Series',
  'summit-recap-rinjani-instastory',
  'Pendakian Gunung',
  'instastory',
  'Desain Instastory Kekinian 9:16 (1080x1920) untuk recap pendakian Gunung Rinjani! Lengkap dengan tipografi modern, timestamp puncak, elevasi, dan color grading dramatis yang langsung siap masuk Highlight IG.',
  '/images/portfolios/story-rinjani/story-2.webp',
  '["/images/portfolios/story-rinjani/story-1.webp","/images/portfolios/story-rinjani/story-2.webp","/images/portfolios/story-rinjani/story-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-19'
),
(
  'Eternal Vows — Intimate Pre-Wedding Editorial',
  'eternal-vows-prewedding-editorial',
  'Wedding / Pre-wedding',
  'feed',
  'Momen sakral pre-wedding & akad tampil makin elegan dan timeless dalam format 3 slide seamless 1080x1440 dengan tipografi romantis dan color grading hangat.',
  '/images/portfolios/wedding/slide-1.webp',
  '["/images/portfolios/wedding/slide-1.webp","/images/portfolios/wedding/slide-2.webp","/images/portfolios/wedding/slide-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-18'
),
(
  'Class of 2026 — Cinematic Graduation Story',
  'class-of-2026-graduation-wisuda',
  'Graduation / Wisuda',
  'feed',
  'Rayakan momen kelulusan yang tak terlupakan dengan desain feed wisuda nyambung 3 slide! Tipografi editorial berkelas, retouch bersih, dan palet warna premium.',
  '/images/portfolios/graduation/slide-1.webp',
  '["/images/portfolios/graduation/slide-1.webp","/images/portfolios/graduation/slide-2.webp","/images/portfolios/graduation/slide-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-17'
),
(
  'Bromo Sunrise & Lautan Awan — Instastory Vibes',
  'bromo-sunrise-instastory-vibes',
  'Pendakian Gunung',
  'instastory',
  '3 Frame Instastory 1080x1920 bernuansa sinematik dari fajar biru Penanjakan hingga cahaya emas Gunung Bromo. Bikin story pendakianmu tampil beda dan estetik!',
  '/images/portfolios/story-bromo/story-2.webp',
  '["/images/portfolios/story-bromo/story-1.webp","/images/portfolios/story-bromo/story-2.webp","/images/portfolios/story-bromo/story-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-16'
),
(
  'Calming Vibes Series — Tebing Kelingking Nusa Penida',
  'biru-toska-nusa-penida',
  'Canyoning / Outdoor',
  'feed',
  'Terinspirasi dari Calming Vibes Series kami untuk konten petualangan alam terbuka & canyoning. Gradasi air laut toska dan lekukan tebing kapur jadi panggung sinematik 6 slide seamless.',
  '/images/portfolios/nusapenida/slide-1.webp',
  '["/images/portfolios/nusapenida/slide-1.webp","/images/portfolios/nusapenida/slide-2.webp","/images/portfolios/nusapenida/slide-3.webp","/images/portfolios/nusapenida/slide-4.webp","/images/portfolios/nusapenida/slide-5.webp","/images/portfolios/nusapenida/slide-6.webp"]'::jsonb,
  6,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-15'
),
(
  'Nusa Penida Escape — Calming Instastory 9:16',
  'nusa-penida-calming-instastory',
  'Canyoning / Outdoor',
  'instastory',
  'Instastory 9:16 untuk petualangan pantai & outdoor — memadukan warna laut toska alami, tipografi editorial Inner Peace, dan ritme storytelling yang enak diikuti.',
  '/images/portfolios/story-nusapenida/story-1.webp',
  '["/images/portfolios/story-nusapenida/story-1.webp","/images/portfolios/story-nusapenida/story-2.webp","/images/portfolios/story-nusapenida/story-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-12'
),
(
  'Slow Morning Gathering — Senja Coffee Event',
  'slow-morning-senja-coffee',
  'Event / Acara',
  'feed',
  'Dokumentasi acara komunitas, coffee workshop, & gathering tampil makin kohesif dalam 6 slide seamless bernuansa hangat Japandi.',
  '/images/portfolios/cafe/slide-1.webp',
  '["/images/portfolios/cafe/slide-1.webp","/images/portfolios/cafe/slide-2.webp","/images/portfolios/cafe/slide-3.webp","/images/portfolios/cafe/slide-4.webp","/images/portfolios/cafe/slide-5.webp","/images/portfolios/cafe/slide-6.webp"]'::jsonb,
  6,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-08'
),
(
  'Kaldera Bromo: Dari Langit Senja ke Lautan Awan',
  'kaldera-bromo-lautan-awan',
  'Pendakian Gunung',
  'feed',
  'Carousel Pendakian Gunung 9 slide paling epik untuk storytelling ekspedisi penuh! Transisi palet warna alam dari biru fajar menuju cahaya emas mentari pagi.',
  '/images/portfolios/bromo/slide-1.webp',
  '["/images/portfolios/bromo/slide-1.webp","/images/portfolios/bromo/slide-2.webp","/images/portfolios/bromo/slide-3.webp","/images/portfolios/bromo/slide-4.webp","/images/portfolios/bromo/slide-5.webp","/images/portfolios/bromo/slide-6.webp","/images/portfolios/bromo/slide-7.webp","/images/portfolios/bromo/slide-8.webp","/images/portfolios/bromo/slide-9.webp"]'::jsonb,
  9,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-11-02'
),
(
  'Aurelia Botanicals & Shibuya Series',
  'shibuya-after-rain-street',
  'Other (Lainnya)',
  'feed',
  'Pantulan neon di aspal basah Tokyo dipadukan tipografi modern dalam format 3 slide seamless. Cocok untuk street photography, showcase produk, atau proyek kreatif lainnya.',
  '/images/portfolios/tokyo/slide-1.webp',
  '["/images/portfolios/tokyo/slide-1.webp","/images/portfolios/tokyo/slide-2.webp","/images/portfolios/tokyo/slide-3.webp"]'::jsonb,
  3,
  'https://instagram.com/daofeed.in',
  'published',
  false,
  '2026-10-27'
)
on conflict (slug) do nothing;

insert into public.testimonials (client_name, client_handle, role_or_category, content, chat_reply, chat_time, rating)
select * from (values
  ('Raka Pratama', '@rakapratama.id', 'Pendaki & Mountain Creator', 'Gilaaa kak, hasil seri pendakian Sumbing & Rinjani 6 slide-nya nyambung banget kayak lukisan! Info jalur & estimasi waktunya rapi pol, baru post 2 jam langsung tembus 4.200 likes 🔥', 'Wah makasih banyak Kak Raka! Seneng banget lihat engagement-nya naik drastis 🙌🏔️', '19:42', 5),
  ('Nadia Kusuma', '@senjacoffee.jkt', 'Owner Senja Coffee', 'Adminnya gercep banget, kirim foto sore eh besok paginya udah jadi! Feed Instagram kami langsung naik kelas, layout kohesif dan tipografinya berkarakter 💖', 'Siap Kak Nadia! Ditunggu batch konten berikutnya ya ☕✨', '11:15', 5),
  ('Dimas Aditya', '@dimas.visuals', 'Komunitas Pendaki Jogja', 'Berasa banget Daooo paham jiwa pendaki! Bukan cuma estetik, tapi detail fotonya juga dibersihin (cleanup) dari objek mengganggu dan resolusi 1080x1440 tetap super tajam!', 'Presisi visual & storytelling pendakian memang fokus utama kami Mas Dimas. Thank you! 📸', '16:08', 5),
  ('Clara Wijaya', '@aureliabotanicals', 'Founder Brand Lokal', 'Suka banget sama paket 3 slide-nya. Clean ala editorial high-end tapi tetap warm dengan palet warna alam. Revisi 1x gratisnya juga cepet banget dibantu.', 'Makasih Kak Clara! Sukses terus untuk campaign barunya 🚀💖', '14:33', 5),
  ('Bima Sakti', '@bimasakti_mt', 'Outdoor Enthusiast', 'Awalnya cuma iseng main game Seamless Puzzle di web, eh menang diskon 10% terus langsung order paket 9 slide Bromo & Sindoro. Worth it parah sih ini! 🥳', 'Hahaha congrats juara puzzle Kak Bima! Ditunggu dokumentasi puncak berikutnya 🏔️🔥', '20:05', 5)
) as seed(client_name, client_handle, role_or_category, content, chat_reply, chat_time, rating)
where not exists (select 1 from public.testimonials limit 1);

-- Timeline & Invoice fields on client_orders
alter table public.client_orders
  add column if not exists client_whatsapp text,
  add column if not exists due_date text,
  add column if not exists invoice_number text,
  add column if not exists invoice_issued_at text,
  add column if not exists payment_status text not null default 'belum_bayar';

-- Website Visitor Analytics table
create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  path text not null default '/',
  visitor_id text not null,
  device text not null default 'desktop',
  created_at timestamptz not null default now()
);

create index if not exists idx_site_visits_created_at on public.site_visits (created_at desc);

alter table public.site_visits enable row level security;

drop policy if exists "Public can record site visits" on public.site_visits;
create policy "Public can record site visits"
  on public.site_visits
  for insert
  with check (true);

drop policy if exists "Authenticated admin can read site visits" on public.site_visits;
create policy "Authenticated admin can read site visits"
  on public.site_visits
  for select
  using (auth.role() = 'authenticated');
