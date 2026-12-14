import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import {
  BUNDLED_UPLOADS_DIR,
  readUploadedFileFromRedis,
  UPLOADS_DIR,
} from "@/lib/local-store";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

function findExistingMediaPath(cleaned: string[]): string | null {
  const candidates =
    UPLOADS_DIR === BUNDLED_UPLOADS_DIR
      ? [UPLOADS_DIR]
      : [UPLOADS_DIR, BUNDLED_UPLOADS_DIR];

  for (const baseDir of candidates) {
    const rootDir = path.resolve(baseDir);
    const resolvedPath = path.resolve(baseDir, ...cleaned);
    if (
      !resolvedPath.startsWith(rootDir + path.sep) &&
      resolvedPath !== rootDir
    ) {
      continue;
    }
    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      return resolvedPath;
    }
  }
  return null;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Prevent directory traversal
  const cleaned = segments.map((s) => path.basename(s));
  const resolvedPath = findExistingMediaPath(cleaned);

  if (!resolvedPath) {
    // Fall back to Upstash Redis per-image media store when deployed on Vercel
    if (cleaned.length >= 2) {
      const redisFile = await readUploadedFileFromRedis(
        cleaned[0],
        cleaned[cleaned.length - 1]
      );
      if (redisFile) {
        return new NextResponse(new Uint8Array(redisFile.buffer), {
          status: 200,
          headers: {
            "Content-Type": redisFile.mimeType,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }
    return new NextResponse("Not Found", { status: 404 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME_MAP[ext] || "application/octet-stream";
  const fileBuffer = fs.readFileSync(resolvedPath);

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
