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
  { name: "Midnight Indigo", value: "#4F46E5" },
  { name: "Vibrant Coral", value: "#FF3B30" },
  { name: "Emerald Mint", value: "#10B981" },
  { name: "Sunset Orange", value: "#FF6B00" },
  { name: "Berry Pink", value: "#EC4899" },
  { name: "Deep Graphite", value: "#1D1D1F" },
];
