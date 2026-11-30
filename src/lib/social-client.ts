"use client";

const LIKED_KEY = "daofeed_liked_portfolios";
const SAVED_KEY = "daofeed_saved_portfolios";
export const LIKE_SYNC_EVENT = "daofeed:like-sync";

function readIdSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === "string"))
      : new Set();
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage errors
  }
}

export function isPortfolioLiked(id: string): boolean {
  return readIdSet(LIKED_KEY).has(id);
}

export function setPortfolioLikedLocal(id: string, liked: boolean): void {
  const set = readIdSet(LIKED_KEY);
  if (liked) set.add(id);
  else set.delete(id);
  writeIdSet(LIKED_KEY, set);
}

export function isPortfolioSaved(id: string): boolean {
  return readIdSet(SAVED_KEY).has(id);
}

export function togglePortfolioSavedLocal(id: string): boolean {
  const set = readIdSet(SAVED_KEY);
  const next = !set.has(id);
  if (next) set.add(id);
  else set.delete(id);
  writeIdSet(SAVED_KEY, set);
  return next;
}

export function emitLikeSync(
  portfolioId: string,
  liked: boolean,
  likesCount: number
): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(LIKE_SYNC_EVENT, {
      detail: { portfolioId, liked, likesCount },
    })
  );
}

export async function sharePortfolioLink(
  title: string,
  slug: string
): Promise<"shared" | "copied" | "failed"> {
  if (typeof window === "undefined") return "failed";
  const url = `${window.location.origin}/portfolio/${slug}`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: `${title} — ALAMDA CREACTIVE STUDIO`,
        text: `Lihat karya "${title}" dari ALAMDA CREACTIVE STUDIO ✨`,
        url,
      });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "failed";
      }
      // Fallback to clipboard below
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
