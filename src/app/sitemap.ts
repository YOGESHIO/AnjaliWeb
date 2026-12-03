import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await db.course.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } });
  const now = new Date();
  const pages: [string, number][] = [
    ["/", 1],
    ["/programs", 0.9],
    ["/book-demo", 0.9],
    ["/about", 0.8],
    ["/contact", 0.8],
    ["/gallery", 0.6],
    ["/privacy-policy", 0.2],
    ["/cookie-policy", 0.2],
    ["/terms", 0.2],
  ];
  return [
    ...pages.map(([p, priority]) => ({ url: siteUrl(p), lastModified: now, priority })),
    ...courses.map((c) => ({ url: siteUrl(`/programs/${c.slug}`), lastModified: c.updatedAt, priority: 0.85 })),
  ];
}
