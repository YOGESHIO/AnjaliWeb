import "server-only";
import { mkdir, writeFile, unlink, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { randomToken } from "@/lib/crypto";

/**
 * Local-disk storage for uploaded media. Files are stored outside /public with random
 * names and served by the /media/[...key] route. For multi-server or serverless hosting,
 * swap these functions for S3 / Cloudflare R2 / Vercel Blob - callers only use
 * saveUpload/readUpload/deleteUpload.
 */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./storage/uploads");
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

export const ALLOWED_TYPES: Record<string, { ext: string; kind: "image" | "video" }> = {
  "image/jpeg": { ext: "jpg", kind: "image" },
  "image/png": { ext: "png", kind: "image" },
  "image/webp": { ext: "webp", kind: "image" },
  "image/gif": { ext: "gif", kind: "image" },
  "image/avif": { ext: "avif", kind: "image" },
  "video/mp4": { ext: "mp4", kind: "video" },
  "video/webm": { ext: "webm", kind: "video" },
};

/** Detects the real file type from its first bytes (never trust the browser-provided type). */
export function sniffMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") return "image/avif";
    return "video/mp4";
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

export type SavedUpload = { storageKey: string; url: string; mimeType: string; size: number };

export async function saveUpload(file: File): Promise<SavedUpload> {
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  const type = mime ? ALLOWED_TYPES[mime] : undefined;
  if (!mime || !type) throw new Error("Unsupported file type. Upload JPG, PNG, WEBP, GIF, AVIF, MP4 or WEBM files.");
  const limit = type.kind === "video" ? MAX_VIDEO_BYTES : MAX_UPLOAD_BYTES;
  if (buf.length > limit) throw new Error(`File is too large. Maximum size is ${Math.round(limit / 1024 / 1024)} MB.`);

  const now = new Date();
  const dir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const storageKey = `${dir}/${randomToken(12)}.${type.ext}`;
  await mkdir(path.join(UPLOAD_DIR, dir), { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, storageKey), buf, { flag: "wx" });
  return { storageKey, url: `/media/${storageKey}`, mimeType: mime, size: buf.length };
}

function resolveKey(key: string) {
  if (!/^\d{4}\/\d{2}\/[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(key)) return null;
  const full = path.resolve(UPLOAD_DIR, key);
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

export async function readUpload(key: string) {
  const full = resolveKey(key);
  if (!full) return null;
  try {
    const [data, info] = await Promise.all([readFile(full), stat(full)]);
    const ext = key.split(".").pop()!;
    const mime = Object.entries(ALLOWED_TYPES).find(([, v]) => v.ext === ext)?.[0] ?? "application/octet-stream";
    return { data, mime, mtime: info.mtime };
  } catch {
    return null;
  }
}

export async function deleteUpload(key: string) {
  const full = resolveKey(key);
  if (full) await unlink(full).catch(() => undefined);
}
