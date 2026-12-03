import type { Metadata } from "next";
import Link from "next/link";
import { Play, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { videoThumbnail } from "@/lib/utils";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { CategoryManager } from "./GalleryForms";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryAdminPage({ searchParams }: { searchParams: Promise<{ saved?: string; category?: string }> }) {
  await requireAdminPage("media:edit");
  const sp = await searchParams;
  const [categories, items] = await Promise.all([
    db.galleryCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { items: true } } } }),
    db.galleryItem.findMany({
      where: sp.category ? { categoryId: sp.category === "none" ? null : sp.category } : {},
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: { category: { select: { name: true } } },
    }),
  ]);
  return (
    <>
      <PageHeader
        title="Gallery"
        description="Photos and videos shown on the Gallery & Media page."
        actions={<Link href="/admin/gallery/new" className="admin-btn admin-btn-primary"><Plus className="h-4 w-4" /> Add photo or video</Link>}
      />
      {sp.saved && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Gallery item saved.</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          <div className="mb-4 flex flex-wrap gap-1.5">
            <Link href="/admin/gallery" className={`rounded-full px-3 py-1.5 text-sm font-medium ${!sp.category ? "bg-navy text-white" : "bg-white ring-1 ring-gray-200"}`}>All</Link>
            {categories.map((c) => (
              <Link key={c.id} href={`/admin/gallery?category=${c.id}`} className={`rounded-full px-3 py-1.5 text-sm font-medium ${sp.category === c.id ? "bg-navy text-white" : "bg-white ring-1 ring-gray-200"}`}>
                {c.name} <span className="opacity-70">{c._count.items}</span>
              </Link>
            ))}
          </div>
          {items.length === 0 ? (
            <EmptyState title="No gallery items yet">Upload training photos and videos to populate the public gallery.</EmptyState>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((it) => {
                const thumb = it.imageUrl || videoThumbnail(it.videoUrl);
                return (
                  <li key={it.id}>
                    <Link href={`/admin/gallery/${it.id}`} className="admin-card block overflow-hidden hover:shadow-sm">
                      <div className="relative aspect-video bg-gray-100">
                        {thumb && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={thumb} alt={it.altText ?? ""} loading="lazy" className="h-full w-full object-cover" />
                        )}
                        {it.type === "VIDEO" && (
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="rounded-full bg-black/50 p-2 text-white"><Play className="h-5 w-5" /></span>
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="truncate text-sm font-medium">{it.title}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                          {it.category?.name ?? "Uncategorised"} {!it.published && <Badge>Hidden</Badge>}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Card title="Categories">
          <CategoryManager categories={categories.map((c) => ({ id: c.id, name: c.name, sortOrder: c.sortOrder, count: c._count.items }))} />
        </Card>
      </div>
    </>
  );
}
