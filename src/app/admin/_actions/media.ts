"use server";

import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { deleteUpload } from "@/lib/storage";
import { guarded, optStr, refreshAll, str, type ActionState } from "@/lib/admin-form";

export async function updateMediaAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.mediaAsset.update({ where: { id }, data: { altText: optStr(fd, "altText", 200), caption: optStr(fd, "caption", 500) } });
    await audit(admin.id, "UPDATE", "media", id);
    refreshAll("media");
    return { ok: true, message: "Saved." };
  });
}

/** Deletes the file. Content that still links to it will show a placeholder, so usage is checked first. */
export async function deleteMediaAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const asset = await db.mediaAsset.findUniqueOrThrow({ where: { id } });
    const url = asset.url;
    const [courses, testimonials, gallery, blocks] = await Promise.all([
      db.course.count({ where: { imageUrl: url } }),
      db.testimonial.count({ where: { OR: [{ photoUrl: url }, { videoUrl: url }] } }),
      db.galleryItem.count({ where: { OR: [{ imageUrl: url }, { videoUrl: url }] } }),
      db.contentBlock.findMany({ select: { data: true } }).then((rows) => rows.filter((r) => JSON.stringify(r.data).includes(url)).length),
    ]);
    const settings = await db.websiteSetting.findMany({ select: { value: true } }).then((rows) => rows.filter((r) => JSON.stringify(r.value).includes(url)).length);
    const uses = courses + testimonials + gallery + blocks + settings;
    if (uses > 0 && str(fd, "force", 5) !== "1") {
      return { ok: false, message: `This file is still used in ${uses} place${uses > 1 ? "s" : ""} (programs, testimonials, gallery, page content or settings). Replace it there first.` };
    }
    await db.mediaAsset.delete({ where: { id } });
    await deleteUpload(asset.storageKey);
    await audit(admin.id, "DELETE", "media", id, { name: asset.originalName });
    refreshAll("media");
    return { ok: true, message: "File deleted." };
  });
}
