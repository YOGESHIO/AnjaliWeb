import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Star, Video } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdminPage("content:edit");
  const { saved } = await searchParams;
  const items = await db.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], include: { course: { select: { title: true } } } });
  const samples = items.filter((t) => t.isSample && t.published).length;
  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Student and client feedback shown on the homepage and program pages."
        actions={<Link href="/admin/testimonials/new" className="admin-btn admin-btn-primary"><Plus className="h-4 w-4" /> Add testimonial</Link>}
      />
      {saved && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Testimonial saved.</p>}
      {samples > 0 && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {samples} sample placeholder{samples > 1 ? "s are" : " is"} published and labelled “Sample” on the website. Replace them with genuine testimonials, or unpublish them.
        </p>
      )}
      {items.length === 0 ? (
        <EmptyState title="No testimonials yet" />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((t) => (
            <li key={t.id}>
              <Link href={`/admin/testimonials/${t.id}`} className="admin-card block h-full p-4 hover:shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{t.name}</span>
                  {t.isSample && <Badge tone="amber">Sample</Badge>}
                  {!t.published && <Badge>Hidden</Badge>}
                  {t.videoUrl && <Video className="h-4 w-4 text-gray-400" aria-label="Has video" />}
                  {t.rating && <span className="flex items-center gap-0.5 text-xs text-amber-700"><Star className="h-3.5 w-3.5 fill-current" />{t.rating}</span>}
                </div>
                <p className="text-xs text-gray-500">{[t.designation, t.course?.title].filter(Boolean).join(" · ")}</p>
                <p className="mt-2 line-clamp-3 text-sm text-gray-700">“{t.quote}”</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
