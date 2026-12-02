import fs from "fs";
import os from "os";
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

const BUNDLED_DATA_DIR = path.join(process.cwd(), "data");
const BUNDLED_STORE_FILE = path.join(BUNDLED_DATA_DIR, "store.json");
export const BUNDLED_UPLOADS_DIR = path.join(BUNDLED_DATA_DIR, "uploads");

function resolveWritableDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "alamda-studio-data");
  }
  try {
    fs.mkdirSync(BUNDLED_DATA_DIR, { recursive: true });
    fs.accessSync(BUNDLED_DATA_DIR, fs.constants.W_OK);
    return BUNDLED_DATA_DIR;
  } catch {
    return path.join(os.tmpdir(), "alamda-studio-data");
  }
}

const WRITABLE_DATA_DIR = resolveWritableDataDir();
const STORE_FILE = path.join(WRITABLE_DATA_DIR, "store.json");
export const UPLOADS_DIR = path.join(WRITABLE_DATA_DIR, "uploads");

const globalStore = globalThis as unknown as {
  __alamdaLocalStore?: LocalStoreData;
};

function ensureDirs() {
  try {
    fs.mkdirSync(WRITABLE_DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Ignore if filesystem is restricted; in-memory fallback remains active
  }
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

function parseStoreJson(raw: string): LocalStoreData {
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
}

export function readLocalStore(): LocalStoreData {
  ensureDirs();

  // Prefer writable store file (local data/store.json or /tmp/alamda-studio-data/store.json on Vercel)
  if (fs.existsSync(STORE_FILE)) {
    try {
      const data = parseStoreJson(fs.readFileSync(STORE_FILE, "utf8"));
      globalStore.__alamdaLocalStore = data;
      return data;
    } catch {
      // Fall through to memory / bundled seed
    }
  }

  // Return in-memory snapshot if already hydrated in this serverless instance
  if (globalStore.__alamdaLocalStore) {
    return globalStore.__alamdaLocalStore;
  }

  // Seed from bundled read-only data/store.json (preserves all 9 studio portfolios on Vercel)
  if (STORE_FILE !== BUNDLED_STORE_FILE && fs.existsSync(BUNDLED_STORE_FILE)) {
    try {
      const seeded = parseStoreJson(
        fs.readFileSync(BUNDLED_STORE_FILE, "utf8")
      );
      globalStore.__alamdaLocalStore = seeded;
      try {
        fs.writeFileSync(STORE_FILE, JSON.stringify(seeded, null, 2), "utf8");
      } catch {
        // Non-fatal on restricted tmpfs
      }
      return seeded;
    } catch {
      // Fall through to defaultStore
    }
  }

  const initial = defaultStore();
  globalStore.__alamdaLocalStore = initial;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf8");
  } catch {
    // Non-fatal
  }
  return initial;
}

export function writeLocalStore(next: LocalStoreData): void {
  globalStore.__alamdaLocalStore = next;
  ensureDirs();
  try {
    const tmpFile = `${STORE_FILE}.${Date.now()}.${Math.random()
      .toString(36)
      .slice(2, 6)}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), "utf8");
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(next, null, 2), "utf8");
    } catch {
      // Keep in-memory state active even if disk write is unavailable
    }
  }
}

export function saveUploadedFileLocally(
  folder: string,
  filename: string,
  buffer: Buffer
): string {
  ensureDirs();
  const safeFolder =
    folder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "uploads";
  const safeName =
    filename.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 96) ||
    `slide-${Date.now()}.webp`;

  const targetDir = path.join(UPLOADS_DIR, safeFolder);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, safeName);
  fs.writeFileSync(targetPath, buffer);

  return `/api/media/${safeFolder}/${safeName}`;
}
