import fs from "fs";
import path from "path";
import {
  DEFAULT_SETTINGS,
  DUMMY_PORTFOLIOS,
  DUMMY_TESTIMONIALS,
} from "@/data/dummy-data";
import {
  ClientOrder,
  MemberAccount,
  MemberShowcaseComment,
  MemberShowcasePost,
  normalizePortfolioCategory,
  PointTransaction,
  Portfolio,
  PortfolioComment,
  SiteSettings,
  SiteVisitEvent,
  Testimonial,
} from "@/types/database";

export interface LocalStoreData {
  portfolios: Portfolio[];
  settings: SiteSettings;
  testimonials: Testimonial[];
  comments: PortfolioComment[];
  orders: ClientOrder[];
  members: MemberAccount[];
  pointTransactions: PointTransaction[];
  memberShowcases: MemberShowcasePost[];
  memberShowcaseComments: MemberShowcaseComment[];
  visits: SiteVisitEvent[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function defaultStore(): LocalStoreData {
  return {
    portfolios: [...DUMMY_PORTFOLIOS],
    settings: { ...DEFAULT_SETTINGS },
    testimonials: [...DUMMY_TESTIMONIALS],
    comments: [],
    orders: [],
    members: [],
    pointTransactions: [],
    memberShowcases: [],
    memberShowcaseComments: [],
    visits: [],
  };
}

export function readLocalStore(): LocalStoreData {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = defaultStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const comments: PortfolioComment[] = Array.isArray(parsed.comments)
      ? parsed.comments
      : [];

    const normalizedPortfolios = Array.isArray(parsed.portfolios)
      ? parsed.portfolios.map((p) => {
          const itemCommentsCount = comments.filter(
            (c) => c.portfolio_id === p.id
          ).length;
          return {
            ...p,
            category: normalizePortfolioCategory(p.category),
            media_type:
              p.media_type === "instastory"
                ? ("instastory" as const)
                : ("feed" as const),
            likes_count: typeof p.likes_count === "number" ? p.likes_count : 0,
            comments_count: itemCommentsCount,
          };
        })
      : [...DUMMY_PORTFOLIOS];

    const hasOnlyDemos = normalizedPortfolios.every((p) =>
      p.id.startsWith("demo-")
    );
    const mergedPortfolios = hasOnlyDemos
      ? [
          ...normalizedPortfolios,
          ...DUMMY_PORTFOLIOS.filter(
            (d) => !normalizedPortfolios.some((p) => p.id === d.id)
          ),
        ]
      : normalizedPortfolios;

    return {
      portfolios: mergedPortfolios,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
      testimonials: Array.isArray(parsed.testimonials)
        ? parsed.testimonials
        : [...DUMMY_TESTIMONIALS],
      comments,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      pointTransactions: Array.isArray(parsed.pointTransactions)
        ? parsed.pointTransactions
        : [],
      memberShowcases: Array.isArray(parsed.memberShowcases)
        ? parsed.memberShowcases
        : [],
      memberShowcaseComments: Array.isArray(parsed.memberShowcaseComments)
        ? parsed.memberShowcaseComments
        : [],
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
    };
  } catch {
    const fallback = defaultStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(fallback, null, 2), "utf8");
    return fallback;
  }
}

export function writeLocalStore(next: LocalStoreData): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), "utf8");
  fs.renameSync(tmpFile, STORE_FILE);
}

export function saveUploadedFileLocally(
  folder: string,
  filename: string,
  buffer: Buffer
): string {
  ensureDirs();
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "uploads";
  const safeName =
    filename.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 96) ||
    `slide-${Date.now()}.webp`;

  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, safeName);
  fs.writeFileSync(targetPath, buffer);

  return `/api/media/${safeFolder}/${safeName}`;
}
