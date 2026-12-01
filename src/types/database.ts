export type PortfolioCategory =
  | "Pendakian Gunung"
  | "Wedding / Pre-wedding"
  | "Graduation / Wisuda"
  | "Canyoning / Outdoor"
  | "Event / Acara"
  | "Other (Lainnya)";

export type PortfolioStatus = "published" | "draft";

export type PortfolioMediaType = "feed" | "instastory";

export type ThemeMode = "light" | "dark" | "auto";

export const CUSTOM_CONCEPT_VALUE = "Tulis Konsep Sendiri...";

export const DESIGN_CONCEPT_OPTIONS = [
  {
    number: "1",
    value: "Seamless Carousel Aesthetic (Nyambung & Rapi)",
    shortLabel: "Seamless Carousel",
  },
  {
    number: "2",
    value: "Editorial & Clean Typography (Modern Minimalist)",
    shortLabel: "Editorial Typography",
  },
  {
    number: "3",
    value: "Moody & Cinematic Vibe (Nuansa Hangat/Dramatis)",
    shortLabel: "Moody & Cinematic",
  },
  {
    number: "4",
    value: "Magazine Layout & Storytelling (Kekinian)",
    shortLabel: "Magazine Layout",
  },
  {
    number: "✍️",
    value: CUSTOM_CONCEPT_VALUE,
    shortLabel: "Konsep Custom",
  },
] as const;

export interface PortfolioComment {
  id: string;
  portfolio_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export type OrderStatus =
  | "baru"
  | "diproses"
  | "revisi"
  | "acc_menunggu_bayar"
  | "selesai"
  | "dibatalkan";

export interface OrderStatusMeta {
  value: OrderStatus;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export const ORDER_STATUS_OPTIONS: OrderStatusMeta[] = [
  {
    value: "baru",
    label: "Order Baru",
    shortLabel: "Baru",
    badgeClass:
      "bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/25 dark:bg-sky-400/20 dark:text-sky-300",
  },
  {
    value: "diproses",
    label: "Sedang Dikerjakan",
    shortLabel: "Diproses",
    badgeClass:
      "bg-indigo-500/15 text-indigo-700 ring-1 ring-indigo-500/25 dark:bg-indigo-400/20 dark:text-indigo-300",
  },
  {
    value: "revisi",
    label: "Proses Revisi",
    shortLabel: "Revisi",
    badgeClass:
      "bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-400/20 dark:text-amber-300",
  },
  {
    value: "acc_menunggu_bayar",
    label: "ACC · Menunggu Pembayaran",
    shortLabel: "Menunggu Bayar",
    badgeClass:
      "bg-purple-500/15 text-purple-700 ring-1 ring-purple-500/25 dark:bg-purple-400/20 dark:text-purple-300",
  },
  {
    value: "selesai",
    label: "Selesai & Lunas",
    shortLabel: "Selesai",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-400/20 dark:text-emerald-300",
  },
  {
    value: "dibatalkan",
    label: "Dibatalkan",
    shortLabel: "Batal",
    badgeClass:
      "bg-rose-500/15 text-rose-700 ring-1 ring-rose-500/25 dark:bg-rose-400/20 dark:text-rose-300",
  },
];

export interface ClientOrder {
  id: string;
  order_code: string;
  client_name: string;
  instagram_username: string;
  tiktok_username?: string | null;
  moment_category: PortfolioCategory;
  moment_details: Record<string, string>;
  design_concept: string;
  service_type: "feed" | "instastory";
  quantity: number;
  unit_price: number;
  include_addon: boolean;
  addon_price: number;
  use_fast_track: boolean;
  estimated_total: number;
  drive_link?: string | null;
  notes?: string | null;
  status: OrderStatus;
  admin_notes?: string | null;
  member_id?: string | null;
  points_earned?: number;
  points_awarded?: boolean;
  voucher_code?: string | null;
  voucher_title?: string | null;
  client_whatsapp?: string | null;
  due_date?: string | null;
  invoice_number?: string | null;
  invoice_issued_at?: string | null;
  payment_status?: "belum_bayar" | "lunas";
  created_at: string;
  updated_at?: string;
}

export type MemberTierId = "explorer" | "summit" | "peak_vip";

export interface MemberVoucher {
  code: string;
  reward_id: string;
  title: string;
  description: string;
  points_cost: number;
  status: "active" | "used";
  created_at: string;
  used_at?: string | null;
  used_order_code?: string | null;
}

export interface MemberAccount {
  id: string;
  member_code: string;
  full_name: string;
  email: string;
  instagram_username: string;
  tiktok_username?: string | null;
  whatsapp_number?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  auth_provider?: "email" | "google";
  google_sub?: string | null;
  password_hash: string;
  points_balance: number;
  lifetime_points: number;
  vouchers: MemberVoucher[];
  created_at: string;
  updated_at?: string;
}

export type MemberPublic = Omit<MemberAccount, "password_hash">;

export interface MemberLeaderboardEntry {
  rank: number;
  member_id: string;
  member_code: string;
  full_name: string;
  instagram_username: string;
  bio: string | null;
  avatar_url: string | null;
  total_orders: number;
  completed_orders: number;
  lifetime_points: number;
  portfolio_uploads_count?: number;
  tier_id: MemberTierId;
  is_current_member?: boolean;
}

export interface MemberLeaderboardData {
  leaderboard: MemberLeaderboardEntry[];
  currentRank: MemberLeaderboardEntry | null;
  nextAbove: MemberLeaderboardEntry | null;
  totalMembers: number;
}

export interface PointTransaction {
  id: string;
  member_id: string;
  type: "earn" | "redeem" | "bonus" | "adjust";
  points: number; // positive for earn/bonus, negative for redeem
  description: string;
  order_code?: string | null;
  created_at: string;
}

export interface RewardOption {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  pointsCost: number;
  valueLabel: string;
  emoji: string;
  badge?: string;
}

export const REWARD_CATALOG: RewardOption[] = [
  {
    id: "free-addon",
    title: "Gratis Add-On Footage Color Grading",
    shortTitle: "Gratis Add-On Grading",
    description:
      "Dapatkan semua file foto mentah yang sudah di-color grading secara gratis (Flat Fee untuk 1 order).",
    pointsCost: 50,
    valueLabel: "Senilai Rp 15.000",
    emoji: "🎞️",
  },
  {
    id: "free-story",
    title: "Gratis 1 Desain Instastory Kekinian",
    shortTitle: "Gratis 1 Instastory",
    description:
      "Tukar poinmu untuk 1 frame desain Instastory premium 9:16 siap upload tanpa biaya.",
    pointsCost: 75,
    valueLabel: "Senilai Rp 15.000",
    emoji: "📱",
  },
  {
    id: "discount-25k",
    title: "Voucher Potongan Harga Rp 25.000",
    shortTitle: "Diskon Rp 25.000",
    description:
      "Potongan langsung Rp 25.000 untuk pemesanan Feed Carousel atau Instastory paket apa saja.",
    pointsCost: 100,
    valueLabel: "Hemat Rp 25.000",
    emoji: "🎟️",
    badge: "Favorit",
  },
  {
    id: "free-3-slides",
    title: "Gratis 3 Slide Desain Feed Carousel",
    shortTitle: "Gratis 3 Slide Feed",
    description:
      "Klaim 3 slide desain Feed Carousel custom dari nol gratis (bisa dipakai sendiri atau dipotong dari paket lebih besar).",
    pointsCost: 150,
    valueLabel: "Senilai Rp 45.000",
    emoji: "✨",
  },
  {
    id: "free-5-slides",
    title: "Gratis 1 Paket Feed 5 Slide Lengkap",
    shortTitle: "Gratis Paket 5 Slide",
    description:
      "Hadiah spesial member setia! Desain Feed Carousel 5 slide lengkap termasuk color grading, cleanup & revisi tanpa batas.",
    pointsCost: 250,
    valueLabel: "Senilai Rp 75.000",
    emoji: "🏆",
    badge: "Best Value",
  },
];

export interface CategoryDetailField {
  key: string;
  label: string;
  placeholder: string;
  required?: boolean;
}

export const CATEGORY_FOLLOWUP_FIELDS: Record<
  PortfolioCategory,
  CategoryDetailField[]
> = {
  "Pendakian Gunung": [
    {
      key: "Nama Gunung",
      label: "Gunung Apa?",
      placeholder: "Contoh: MT. Merbabu / MT. Rinjani / MT. Slamet",
      required: true,
    },
    {
      key: "Via Jalur Pendakian",
      label: "Via Jalur Mana?",
      placeholder: "Contoh: Via Selo / Via Suwanting / Via Bambangan",
      required: true,
    },
    {
      key: "Tanggal / Elevasi",
      label: "Tanggal Pendakian / Elevasi (Opsional)",
      placeholder: "Contoh: 24–25 Nov 2026 · 3.142 MDPL",
    },
  ],
  "Wedding / Pre-wedding": [
    {
      key: "Nama Pasangan",
      label: "Wedding / Pre-wedding Siapa?",
      placeholder: "Contoh: Rizki & Dania",
      required: true,
    },
    {
      key: "Jenis Momen",
      label: "Jenis Momen",
      placeholder: "Contoh: Pre-wedding / Lamaran / Akad & Resepsi",
      required: true,
    },
    {
      key: "Tanggal / Lokasi Acara",
      label: "Tanggal & Lokasi Acara (Opsional)",
      placeholder: "Contoh: Yogyakarta, 15 Des 2026",
    },
  ],
  "Graduation / Wisuda": [
    {
      key: "Nama Kampus",
      label: "Graduation di Kampus Mana?",
      placeholder: "Contoh: Universitas Ahmad Dahlan / UGM / UII",
      required: true,
    },
    {
      key: "Jurusan / Fakultas",
      label: "Jurusan / Fakultas & Gelar",
      placeholder: "Contoh: Pendidikan Dokter / Informatika (S.Kom)",
      required: true,
    },
    {
      key: "Nama Wisudawan",
      label: "Nama Wisudawan di Desain (Opsional)",
      placeholder: "Contoh: Ellyta Putri, S.Pd (kosongkan jika sama)",
    },
  ],
  "Canyoning / Outdoor": [
    {
      key: "Lokasi / Destinasi",
      label: "Lokasi / Nama Destinasi Outdoor",
      placeholder: "Contoh: Kali Kebo / Curug Cikaso / Goa Jomblang",
      required: true,
    },
    {
      key: "Jenis Aktivitas",
      label: "Jenis Aktivitas Outdoor",
      placeholder: "Contoh: Canyoning / Rafting / Trekking / Camping",
      required: true,
    },
  ],
  "Event / Acara": [
    {
      key: "Nama Event / Acara",
      label: "Nama Event / Acara",
      placeholder: "Contoh: CERMAS PK FK UAD / Gathering XBI Kendal",
      required: true,
    },
    {
      key: "Penyelenggara & Lokasi",
      label: "Penyelenggara / Lokasi & Tanggal",
      placeholder: "Contoh: BEM FK UAD · Yogyakarta, Nov 2026",
      required: true,
    },
  ],
  "Other (Lainnya)": [
    {
      key: "Jenis Momen / Kebutuhan",
      label: "Jenis Momen / Kebutuhan Desain",
      placeholder: "Contoh: Katalog Merchandise, Liburan Keluarga, Personal Brand",
      required: true,
    },
    {
      key: "Judul / Detail Tambahan",
      label: "Judul / Nama Brand / Detail Utama",
      placeholder: "Contoh: Official Merchandise XBI Kendal",
    },
  ],
};

export interface MemberShowcaseComment {
  id: string;
  showcase_id: string;
  member_id?: string | null;
  author_name: string;
  author_handle?: string | null;
  author_avatar?: string | null;
  content: string;
  created_at: string;
}

export type VisitDeviceType = "mobile" | "tablet" | "desktop";

export interface SiteVisitEvent {
  id: string;
  path: string;
  visitor_id: string;
  device: VisitDeviceType;
  created_at: string;
}

export interface VisitorAnalyticsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  last7DaysVisits: number;
  last7DaysChart: { date: string; label: string; visits: number }[];
  topPages: { path: string; label: string; visits: number }[];
  deviceSplit: { mobile: number; tablet: number; desktop: number };
}

export interface MemberShowcasePost {
  id: string;
  member_id: string;
  member_name: string;
  member_handle: string;
  member_avatar?: string | null;
  member_code: string;
  order_code: string;
  title: string;
  category: PortfolioCategory;
  media_type: PortfolioMediaType;
  caption: string;
  cover_image: string;
  slides: string[];
  slide_count: number;
  instagram_url?: string | null;
  likes_count: number;
  comments_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface Portfolio {
  id: string;
  title: string;
  slug: string;
  category: PortfolioCategory;
  media_type: PortfolioMediaType;
  design_concept?: string | null;
  caption: string;
  cover_image: string;
  slides: string[];
  slide_count: number;
  instagram_url?: string | null;
  status: PortfolioStatus;
  is_featured_hero?: boolean;
  likes_count?: number;
  comments_count?: number;
  posted_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  client_handle?: string | null;
  role_or_category?: string | null;
  content: string;
  chat_reply?: string | null;
  chat_time?: string | null;
  screenshot_url?: string | null;
  rating: number;
  created_at?: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  studio_subtitle: string;
  tagline: string;
  accent_color: string;
  dark_neon_color?: string;
  whatsapp_number: string;
  instagram_handle: string;
  instagram_url: string;
  bio_site_url: string;
  tiktok_url: string;
  email: string;
  company_name: string;
  address: string;
  postal_code: string;
  operating_hours: string;
  price_tier_1_5: number;
  price_tier_6_10: number;
  price_tier_11_15: number;
  price_tier_16_20: number;
  price_instastory: number;
  price_addon_footage: number;
  profile_image: string;
  about_title: string;
  about_description: string;
  vision: string;
  mission: string;
  updated_at?: string;
}

export interface CategoryMeta {
  value: PortfolioCategory;
  emoji: string;
  label: string;
}

export const PORTFOLIO_CATEGORY_OPTIONS: CategoryMeta[] = [
  { value: "Pendakian Gunung", emoji: "🏔️", label: "Pendakian Gunung" },
  { value: "Wedding / Pre-wedding", emoji: "💍", label: "Wedding / Pre-wedding" },
  { value: "Graduation / Wisuda", emoji: "🎓", label: "Graduation / Wisuda" },
  { value: "Canyoning / Outdoor", emoji: "🧗", label: "Canyoning / Outdoor" },
  { value: "Event / Acara", emoji: "🎪", label: "Event / Acara" },
  { value: "Other (Lainnya)", emoji: "✨", label: "Other (Lainnya)" },
];

export const PORTFOLIO_CATEGORIES: PortfolioCategory[] =
  PORTFOLIO_CATEGORY_OPTIONS.map((opt) => opt.value);

export function getCategoryEmoji(category: string): string {
  return (
    PORTFOLIO_CATEGORY_OPTIONS.find((opt) => opt.value === category)?.emoji ||
    "✨"
  );
}

/** Migrasi aman untuk kategori lama ke klasifikasi Momen / Acara terbaru */
export function normalizePortfolioCategory(raw?: string): PortfolioCategory {
  if (!raw) return "Pendakian Gunung";
  if (PORTFOLIO_CATEGORIES.includes(raw as PortfolioCategory)) {
    return raw as PortfolioCategory;
  }
  const map: Record<string, PortfolioCategory> = {
    Gunung: "Pendakian Gunung",
    Travel: "Canyoning / Outdoor",
    Cafe: "Event / Acara",
    Produk: "Other (Lainnya)",
    Lainnya: "Other (Lainnya)",
  };
  return map[raw] || "Other (Lainnya)";
}

export const ACCENT_PRESETS = [
  { name: "Apple Blue", value: "#0071E3" },
  { name: "Neon Purple", value: "#A855F7" },
  { name: "Midnight Indigo", value: "#4F46E5" },
  { name: "Vibrant Coral", value: "#FF3B30" },
  { name: "Emerald Mint", value: "#10B981" },
  { name: "Sunset Orange", value: "#FF6B00" },
  { name: "Berry Pink", value: "#EC4899" },
  { name: "Deep Graphite", value: "#1D1D1F" },
];

export const DARK_NEON_PRESETS = [
  { name: "Neon Purple", value: "#A855F7" },
  { name: "Electric Violet", value: "#8B5CF6" },
  { name: "Neon Magenta", value: "#EC4899" },
  { name: "Cyber Cyan", value: "#06B6D4" },
  { name: "Neon Emerald", value: "#10B981" },
  { name: "Solar Amber", value: "#F59E0B" },
  { name: "Crimson Neon", value: "#F43F5E" },
  { name: "Electric Blue", value: "#3B82F6" },
];
