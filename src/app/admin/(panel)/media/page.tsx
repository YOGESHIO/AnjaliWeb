import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { EmptyState, PageHeader, Pagination } from "@/components/admin/ui";
import { MediaCard, MediaUploader } from "./MediaClient";

export const metadata: Metadata = { title: "Media library" };
const PAGE_SIZE = 24;

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ page?: string; type?: string }> }) {
  await requireAdminPage("media:edit");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const type = sp.type === "image" || sp.type === "video" ? sp.type : undefined;
  const where = { deletedAt: null, ...(type ? { mimeType: { startsWith: `${type}/` } } : {}) };
  const [assets, total] = await Promise.all([
    db.mediaAsset.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.mediaAsset.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Media library" description="Upload photos and videos, then use them in programs, page content, testimonials and the gallery." />
      <MediaUploader />
      <div className="my-4 flex gap-1.5">
        {[{ k: undefined, l: "All" }, { k: "image", l: "Images" }, { k: "video", l: "Videos" }].map((t) => (
          <Link key={t.l} href={t.k ? `/admin/media?type=${t.k}` : "/admin/media"} className={`rounded-full px-3 py-1.5 text-sm font-medium ${type === t.k ? "bg-navy text-white" : "bg-white ring-1 ring-gray-200"}`}>
            {t.l}
          </Link>
        ))}
      </div>
      {assets.length === 0 ? (
        <EmptyState title="No files uploaded yet">Upload Anjali&apos;s portrait, training photos and videos to replace the placeholders on the website.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {assets.map((a) => (
            <MediaCard key={a.id} asset={{ id: a.id, url: a.url, mimeType: a.mimeType, originalName: a.originalName, size: a.size, altText: a.altText, caption: a.caption }} />
          ))}
        </div>
      )}
      <Pagination base="/admin/media" params={{ type }} page={page} pageSize={PAGE_SIZE} total={total} />
    </>
  );
}
