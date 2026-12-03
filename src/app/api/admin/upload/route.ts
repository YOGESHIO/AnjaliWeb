import { db } from "@/lib/db";
import { json } from "@/lib/api";
import { getCurrentAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { isSameOrigin } from "@/lib/request";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_VIDEO_BYTES, saveUpload } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { invalidate } from "@/lib/cache";

/** Admin media upload. File type is detected from the content, never from the name. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ ok: false, message: "Invalid request origin." }, 403);
  const admin = await getCurrentAdmin();
  if (!admin || !can(admin.role, "media:edit")) return json({ ok: false, message: "Not permitted." }, 403);
  if (!rateLimit(`upload:${admin.id}`, 60, 10 * 60_000).ok) return json({ ok: false, message: "Too many uploads. Please wait a moment." }, 429);

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_VIDEO_BYTES + 1024 * 1024) return json({ ok: false, message: "File is too large." }, 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return json({ ok: false, message: "Invalid upload." }, 400);
  }
  if (!(file instanceof File) || file.size === 0) return json({ ok: false, message: "Choose a file to upload." }, 400);

  try {
    const saved = await saveUpload(file);
    const asset = await db.mediaAsset.create({
      data: {
        storageKey: saved.storageKey,
        originalName: file.name.slice(0, 200).replace(/[^\w.\- ()]/g, "_"),
        mimeType: saved.mimeType,
        size: saved.size,
        url: saved.url,
        uploadedById: admin.id,
      },
    });
    await audit(admin.id, "UPLOAD", "media", asset.id, { name: asset.originalName, size: asset.size });
    invalidate("media");
    return json({ ok: true, id: asset.id, url: asset.url, mimeType: asset.mimeType });
  } catch (err) {
    return json({ ok: false, message: err instanceof Error ? err.message : "Upload failed." }, 422);
  }
}
