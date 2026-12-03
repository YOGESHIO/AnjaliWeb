import "server-only";
import { db } from "@/lib/db";
import { cached } from "@/lib/cache";

export type Topic = { title: string; description: string };
export type Transformation = { from: string; to: string };

export function asTopics(v: unknown): Topic[] {
  return Array.isArray(v)
    ? v.filter((x) => x && typeof x === "object").map((x) => ({ title: String(x.title ?? ""), description: String(x.description ?? "") }))
    : [];
}
export function asTransformation(v: unknown): Transformation[] {
  return Array.isArray(v)
    ? v.filter((x) => x && typeof x === "object").map((x) => ({ from: String(x.from ?? ""), to: String(x.to ?? "") }))
    : [];
}

export function getActiveCourses() {
  return cached("courses:active", () =>
    db.course.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
  );
}

export function getCourseBySlug(slug: string) {
  return cached(`courses:slug:${slug}`, () =>
    db.course.findFirst({
      where: { slug, active: true },
      include: { faqs: { where: { published: true }, orderBy: { sortOrder: "asc" } } },
    }),
  );
}

export function getTestimonials(courseId?: string) {
  return cached(`testimonials:${courseId ?? "all"}`, () =>
    db.testimonial.findMany({
      where: { published: true, ...(courseId ? { OR: [{ courseId }, { courseId: null }] } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: 9,
    }),
  );
}

export function getFaqs(category?: string) {
  return cached(`faqs:${category ?? "all"}`, () =>
    db.faq.findMany({
      where: { published: true, courseId: null, ...(category ? { category } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
  );
}

export function getGallery() {
  return cached("gallery", async () => {
    const [categories, items] = await Promise.all([
      db.galleryCategory.findMany({ orderBy: { sortOrder: "asc" } }),
      db.galleryItem.findMany({ where: { published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
    ]);
    return { categories, items };
  });
}
