# DaoFeed (Daooo | Aesthetic Visuals Studio) — Website Portfolio Carousel Seamless ✨

Website portfolio lengkap bergaya **Apple Style Modern + Playful** untuk **DaoFeed** (**Daooo | Aesthetic Visuals Studio** — **PT Alamda Creactive Studio**, Yogyakarta), studio kreatif spesialis Jasa Desain Feed & Carousel Instagram Seamless (`1080 × 1440 px` / rasio `3:4`) khususnya konten pendakian gunung dan petualangan luar ruang. Dibangun dengan **Next.js (App Router)**, **Tailwind CSS**, **Framer Motion**, dan **Supabase** (Database, Auth, & Storage).

---

## Fitur Utama

### Halaman Publik
- **Hero Interaktif**: Headline bergaya Apple, CTA langsung, dan 1 contoh carousel seamless yang bisa langsung di-swipe.
- **Feed Portfolio Bergaya Instagram**: Grid 3 kolom (desktop) & 2 kolom (mobile), filter kategori (`Semua`, `Gunung`, `Travel`, `Produk`, `Cafe`, `Lainnya`), serta kartu dengan efek **Hover 3D Tilt & Parallax**.
- **Detail Portfolio (3D Interactive Carousel Viewer)**: Rasio `1080 × 1440`, bisa di-drag / swipe (mouse & touch) dengan efek 3D tilt, sambungan panorama mulus, indikator dot + counter `1/6`, tombol panah, preview strip panorama utuh, tombol **Bikin Kayak Gini ✨** otomatis ke WhatsApp, dan tombol **Lihat di Instagram**.
- **Cara Order + Form Order WhatsApp**: 3 langkah beranimasi, form order (Nama, Jumlah Slide 3/6/9, Link Google Drive, Catatan) yang mengirim pesan otomatis ke WhatsApp Admin, serta info jam operasional (`09.00 - 21.00 WIB`).
- **Daftar Harga Dinamis**: Tarif per slide bertingkat (`1–5 slide Rp15rb`, `6–10 slide Rp14rb 🔥`, `11–15 slide Rp13rb`, `16–20 slide Rp12rb`), **Instastory Rp15rb/story**, **Add-On Footage Color Grading +Rp15rb Flat Fee**, serta garansi **Revisi Tanpa Batas** — semuanya bisa diubah langsung dari Admin Dashboard.
- **Tentang Kami & Testimoni Client**: Business profile, poin keunggulan, dan testimoni horizontal berbentuk chat bubble interaktif.
- **Game Interaktif "Seamless Puzzle 🎮" + Spin Wheel Hadiah**:
  - 3 Level (`Gampang` 3 slide / 60d, `Medium` 6 slide / 90d, `Pro` 9 slide / 120d).
  - Drag & drop (mendukung touch HP & mouse desktop) + tap-to-swap.
  - Timer hitung mundur, progress bar, tombol **Acak Lagi**, dan **Lihat Petunjuk**.
  - Animasi confetti, efek suara *"ting"* (Web Audio API), pop-up menang & waktu habis.
  - **Spin Wheel Hadiah** (`Diskon 5%`, `Diskon 10%`, `Gratis 1 Slide`, `Gratis Add-On Footage`, plus `Diskon 20%` di Level Pro) lengkap dengan kode voucher otomatis & tombol klaim ke WhatsApp.

### Halaman Admin (`/admin` & `/admin/login`)
- **Login Khusus Admin**: Email + Password menggunakan Supabase Auth (dilengkapi Mode Preview Lokal apabila `.env.local` belum diisi).
- **Upload Portfolio Semudah Instagram**:
  - Drag & drop multiple foto (minimal 3 slide, rasio `1080 × 1440`).
  - **Auto-compress & resize otomatis ke `1080 × 1440` WebP** di browser sebelum upload agar website tetap super ringan.
  - Atur urutan slide & lihat **Live Preview Instagram Carousel** sebelum posting.
  - Tombol **Publish** (langsung tayang di Home tanpa edit kode) & **Simpan Draft**.
- **Kelola Harga, WhatsApp, Warna Aksen, & Testimoni**: Ubah harga paket, nomor WhatsApp tujuan, warna aksen tema website, jam operasional, dan testimoni langsung dari dashboard.

---

## Cara Menjalankan di Lokal (Cepat)

### 1. Install Dependencies
```bash
npm install
```

### 2. Jalankan Mode Development
```bash
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.
> Tanpa mengisi `.env.local`, website langsung berjalan dengan **6 contoh portfolio seamless**, **testimoni dummy**, **game Seamless Puzzle**, dan **Admin Mode Preview Lokal** (`admin@daofeed.id` / `daofeed123`).

---

## Cara Setup Supabase (Database, Storage, & Admin Auth)

Ikuti langkah berikut agar semua data portfolio, foto, harga, dan login admin tersimpan secara permanen di cloud Supabase:

### Langkah 1: Buat Project Supabase
1. Buka [https://supabase.com](https://supabase.com) dan login / daftar akun gratis.
2. Klik **New Project**, beri nama misal `daofeed`, pilih region terdekat (misal **Singapore**), lalu tunggu hingga project aktif.

### Langkah 2: Jalankan SQL Schema
1. Di dashboard Supabase, buka menu **SQL Editor** → klik **New Query**.
2. Salin seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) lalu paste ke editor.
3. Klik **Run** (atau `Cmd/Ctrl + Enter`).
4. Script tersebut akan otomatis membuat:
   - Tabel `portfolios`, `testimonials`, dan `settings`
   - Kebijakan keamanan **Row Level Security (RLS)** (publik hanya bisa melihat portfolio `published`; admin yang login bebas tambah/edit/hapus)
   - Bucket Storage publik bernama **`portfolio-images`** beserta policy upload
   - Data awal (6 portfolio contoh, pengaturan harga default, dan testimoni)

### Langkah 3: Buat Akun Admin (Hanya Kamu)
1. Di dashboard Supabase, buka **Authentication** → **Users**.
2. Klik **Add User** → **Create new user**.
3. Masukkan **Email** dan **Password** khusus admin milikmu, centang **Auto Confirm User**, lalu klik **Create User**.
4. *(Opsional tapi disarankan)* Di **Authentication → Providers → Email**, nonaktifkan **Allow new users to sign up** supaya pengunjung tidak bisa mendaftar akun baru.

### Langkah 4: Hubungkan `.env.local`
1. Salin file `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Di Supabase Dashboard, buka **Project Settings** → **API**.
3. Salin **Project URL** dan **anon public key** ke dalam `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
4. Restart server (`npm run dev`). Sekarang login di `/admin/login` menggunakan akun Supabase Auth milikmu, dan setiap foto baru akan langsung tersimpan di Supabase Storage!

---

## Struktur Folder

```text
daofeed/
├── .env.example
├── README.md
├── supabase/
│   └── schema.sql                 # SQL tabel, RLS, storage bucket, & seed data
├── public/
│   └── images/                    # 6 dummy portfolio seamless + asset game puzzle
└── src/
    ├── app/
    │   ├── layout.tsx             # Root layout + dynamic accent color provider
    │   ├── page.tsx               # Halaman utama publik
    │   ├── portfolio/[slug]/      # Halaman detail portfolio (3D Viewer)
    │   └── admin/                 # Halaman login & dashboard admin
    ├── components/
    │   ├── admin/                 # AdminLogin, AdminDashboard, PortfolioFormModal
    │   ├── carousel/              # SeamlessCarousel3D & TiltPortfolioCard
    │   ├── game/                  # SeamlessPuzzleGame & PrizeSpinWheel
    │   ├── portfolio/             # PortfolioDetailClient
    │   ├── providers/             # SiteThemeProvider (dynamic accent CSS vars)
    │   ├── sections/              # Hero, PortfolioGrid, HowToOrder, Pricing, About
    │   └── ui/                    # Navbar, Footer, MotionSection
    ├── data/
    │   └── dummy-data.ts          # 6 data dummy portfolio, testimoni, & level puzzle
    ├── lib/
    │   ├── supabase/              # Browser & Server Supabase client
    │   ├── data.ts                # Server data fetcher (Supabase + fallback)
    │   ├── demo-store.ts          # Local preview persistence
    │   ├── image-compress.ts      # Auto-compress 1080x1440 WebP uploader
    │   ├── sound.ts               # Web Audio API sound effects ("ting", tick, snap)
    │   └── utils.ts               # Formatter Rupiah, WhatsApp URL, color helpers
    └── types/
        └── database.ts            # TypeScript definitions
```

---

## Deploy ke Vercel
1. Push repository ini ke GitHub.
2. Import project di [vercel.com](https://vercel.com).
3. Tambahkan environment variables `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Klik **Deploy** — website DaoFeed langsung live! 🚀
