"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { CourseVariant, GalleryItemType } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import { CONTENT_BLOCKS, sanitizeBlockData, saveBlock, type BlockDef, type BlockKey } from "@/lib/content";
import { COURSE_ICONS } from "@/components/ui/Icon";
import { FormError, bool, guarded, int, lines, objectList, optStr, refreshAll, required, str, urlOrPath, type ActionState } from "@/lib/admin-form";

const VARIANTS: CourseVariant[] = ["STANDARD", "SCHOOL", "ONE_TO_ONE", "PERSONALITY", "CORPORATE", "EXECUTIVE"];

// ---------------------------------------------------------------------------
// Programs (courses)
// ---------------------------------------------------------------------------

export async function saveCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("courses:edit", async (admin) => {
    const id = str(fd, "id", 40) || null;
    const title = required(str(fd, "title", 150), "title", "Title");
    const slug = slugify(str(fd, "slug", 100) || title);
    if (!slug) throw new FormError("Enter a valid URL slug.", { slug: "Invalid slug." });
    const clash = await db.course.findFirst({ where: { slug, ...(id ? { NOT: { id } } : {}) }, select: { id: true } });
    if (clash) throw new FormError("Another program already uses this URL slug.", { slug: "Already in use." });

    const variant = str(fd, "variant", 20) as CourseVariant;
    const icon = str(fd, "icon", 40);
    const data = {
      title,
      slug,
      shortTitle: optStr(fd, "shortTitle", 80),
      variant: VARIANTS.includes(variant) ? variant : "STANDARD",
      icon: icon in COURSE_ICONS ? icon : "BookOpen",
      tagline: required(str(fd, "tagline", 200), "tagline", "Tagline"),
      summary: required(str(fd, "summary", 500), "summary", "Card summary"),
      heroTitle: optStr(fd, "heroTitle", 200),
      heroSubtitle: optStr(fd, "heroSubtitle", 500),
      description: required(str(fd, "description", 8000), "description", "Description"),
      audience: lines(fd, "audience"),
      topics: objectList(fd, "topics", ["title", "description"]),
      outcomes: lines(fd, "outcomes"),
      features: lines(fd, "features"),
      benefits: objectList(fd, "benefits", ["title", "description"]),
      transformation: objectList(fd, "transformation", ["from", "to"]),
      ctaLabel: str(fd, "ctaLabel", 60) || "Book a Free Demo",
      imageUrl: urlOrPath(fd, "imageUrl", "Image"),
      seoTitle: optStr(fd, "seoTitle", 120),
      seoDescription: optStr(fd, "seoDescription", 320),
      active: bool(fd, "active"),
      showOnHome: bool(fd, "showOnHome"),
      sortOrder: int(fd, "sortOrder", 0, 0, 999),
    };

    const course = id ? await db.course.update({ where: { id }, data }) : await db.course.create({ data });
    await audit(admin.id, id ? "UPDATE" : "CREATE", "course", course.id, { title });
    refreshAll("courses");
    if (!id) redirect(`/admin/courses/${course.id}?created=1`);
    return { ok: true, message: "Program saved." };
  });
}

export async function toggleCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("courses:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const c = await db.course.findUniqueOrThrow({ where: { id } });
    await db.course.update({ where: { id }, data: { active: !c.active } });
    await audit(admin.id, c.active ? "DEACTIVATE" : "ACTIVATE", "course", id);
    refreshAll("courses");
    return { ok: true, message: c.active ? "Program hidden from the website." : "Program is now live." };
  });
}

export async function deleteCourseAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("courses:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const c = await db.course.findUniqueOrThrow({ where: { id }, include: { _count: { select: { leads: true, bookings: true } } } });
    if (c._count.leads || c._count.bookings) {
      throw new FormError("This program has leads or bookings linked to it. Deactivate it instead, so its history is kept.");
    }
    await db.course.delete({ where: { id } });
    await audit(admin.id, "DELETE", "course", id, { title: c.title });
    refreshAll("courses");
    redirect("/admin/courses");
  });
}

// ---------------------------------------------------------------------------
// Content blocks
// ---------------------------------------------------------------------------

export async function saveBlockAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const key = str(fd, "key", 60) as BlockKey;
    const def = CONTENT_BLOCKS[key] as BlockDef | undefined;
    if (!def) throw new FormError("Unknown content section.");
    const raw: Record<string, unknown> = {};
    for (const f of def.fields) {
      if (f.type === "list") raw[f.name] = lines(fd, f.name);
      else if (f.type === "objectList") raw[f.name] = objectList(fd, f.name, f.fields.map((x) => x.name));
      else if (f.type === "url" || f.type === "image" || f.type === "video") raw[f.name] = urlOrPath(fd, f.name, f.label) ?? "";
      else raw[f.name] = str(fd, f.name, 5000);
    }
    await saveBlock(key, sanitizeBlockData(def, raw));
    await audit(admin.id, "UPDATE", "content", key);
    refreshAll("content");
    return { ok: true, message: "Content saved. The website has been updated." };
  });
}

export async function resetBlockAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const key = str(fd, "key", 60) as BlockKey;
    if (!CONTENT_BLOCKS[key]) throw new FormError("Unknown content section.");
    await db.contentBlock.deleteMany({ where: { key } });
    await audit(admin.id, "RESET", "content", key);
    refreshAll("content");
    redirect(`/admin/content/${encodeURIComponent(key)}?reset=1`);
  });
}

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------

export async function saveTestimonialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const id = str(fd, "id", 40) || null;
    const ratingRaw = str(fd, "rating", 2);
    const data = {
      name: required(str(fd, "name", 120), "name", "Name"),
      designation: optStr(fd, "designation", 160),
      quote: required(str(fd, "quote", 3000), "quote", "Feedback"),
      rating: ratingRaw ? Math.min(5, Math.max(1, Number(ratingRaw) || 5)) : null,
      photoUrl: urlOrPath(fd, "photoUrl", "Photo"),
      videoUrl: urlOrPath(fd, "videoUrl", "Video"),
      courseId: str(fd, "courseId", 40) || null,
      isSample: bool(fd, "isSample"),
      published: bool(fd, "published"),
      sortOrder: int(fd, "sortOrder", 0, 0, 999),
    };
    const t = id ? await db.testimonial.update({ where: { id }, data }) : await db.testimonial.create({ data });
    await audit(admin.id, id ? "UPDATE" : "CREATE", "testimonial", t.id);
    refreshAll("testimonials");
    if (!id) redirect("/admin/testimonials?saved=1");
    return { ok: true, message: "Testimonial saved." };
  });
}

export async function deleteTestimonialAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.testimonial.delete({ where: { id } });
    await audit(admin.id, "DELETE", "testimonial", id);
    refreshAll("testimonials");
    redirect("/admin/testimonials");
  });
}

// ---------------------------------------------------------------------------
// FAQs
// ---------------------------------------------------------------------------

export async function saveFaqAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const id = str(fd, "id", 40) || null;
    const courseId = str(fd, "courseId", 40) || null;
    const data = {
      question: required(str(fd, "question", 300), "question", "Question"),
      answer: required(str(fd, "answer", 4000), "answer", "Answer"),
      category: courseId ? "program" : slugify(str(fd, "category", 40)) || "general",
      courseId,
      published: bool(fd, "published"),
      sortOrder: int(fd, "sortOrder", 0, 0, 999),
    };
    const f = id ? await db.faq.update({ where: { id }, data }) : await db.faq.create({ data });
    await audit(admin.id, id ? "UPDATE" : "CREATE", "faq", f.id);
    refreshAll("faqs");
    refreshAll("courses");
    if (!id) redirect("/admin/faqs?saved=1");
    return { ok: true, message: "FAQ saved." };
  });
}

export async function deleteFaqAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("content:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.faq.delete({ where: { id } });
    await audit(admin.id, "DELETE", "faq", id);
    refreshAll("faqs");
    refreshAll("courses");
    redirect("/admin/faqs");
  });
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

export async function saveGalleryItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40) || null;
    const type: GalleryItemType = str(fd, "type", 10) === "VIDEO" ? "VIDEO" : "IMAGE";
    const imageUrl = urlOrPath(fd, "imageUrl", "Image");
    const videoUrl = urlOrPath(fd, "videoUrl", "Video");
    if (type === "IMAGE" && !imageUrl) throw new FormError("Upload or link an image.", { imageUrl: "Image is required." });
    if (type === "VIDEO" && !videoUrl) throw new FormError("Add a video link or upload a video.", { videoUrl: "Video is required." });
    const altText = str(fd, "altText", 200);
    if (type === "IMAGE" && !altText) throw new FormError("Describe the image for screen readers and SEO (alt text).", { altText: "Alt text is required." });

    const asset = imageUrl?.startsWith("/media/") ? await db.mediaAsset.findFirst({ where: { url: imageUrl }, select: { id: true } }) : null;
    const data = {
      type,
      title: required(str(fd, "title", 150), "title", "Title"),
      caption: optStr(fd, "caption", 500),
      altText: altText || null,
      categoryId: str(fd, "categoryId", 40) || null,
      imageUrl,
      videoUrl: type === "VIDEO" ? videoUrl : null,
      mediaAssetId: asset?.id ?? null,
      published: bool(fd, "published"),
      sortOrder: int(fd, "sortOrder", 0, 0, 9999),
    };
    const item = id ? await db.galleryItem.update({ where: { id }, data }) : await db.galleryItem.create({ data });
    await audit(admin.id, id ? "UPDATE" : "CREATE", "gallery_item", item.id);
    refreshAll("gallery");
    if (!id) redirect("/admin/gallery?saved=1");
    return { ok: true, message: "Gallery item saved." };
  });
}

export async function deleteGalleryItemAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.galleryItem.delete({ where: { id } });
    await audit(admin.id, "DELETE", "gallery_item", id);
    refreshAll("gallery");
    redirect("/admin/gallery");
  });
}

export async function saveGalleryCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40) || null;
    const name = required(str(fd, "name", 80), "name", "Category name");
    const slug = slugify(name);
    const clash = await db.galleryCategory.findFirst({ where: { slug, ...(id ? { NOT: { id } } : {}) } });
    if (clash) throw new FormError("A category with this name already exists.", { name: "Already exists." });
    const data = { name, slug, sortOrder: int(fd, "sortOrder", 0, 0, 999) };
    const c = id ? await db.galleryCategory.update({ where: { id }, data }) : await db.galleryCategory.create({ data });
    await audit(admin.id, id ? "UPDATE" : "CREATE", "gallery_category", c.id, { name });
    refreshAll("gallery");
    return { ok: true, message: id ? "Category saved." : "Category added." };
  });
}

export async function deleteGalleryCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("media:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.galleryCategory.delete({ where: { id } });
    await audit(admin.id, "DELETE", "gallery_category", id);
    refreshAll("gallery");
    return { ok: true, message: "Category deleted. Its items are now uncategorised." };
  });
}
