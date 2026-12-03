import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { GalleryItemForm } from "../GalleryForms";
import { deleteGalleryItemAction } from "../../../_actions/content";

export const metadata: Metadata = { title: "Gallery item" };

export default async function GalleryItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("media:edit");
  const { id } = await params;
  const categories = (await db.galleryCategory.findMany({ orderBy: { sortOrder: "asc" } })).map((c) => ({ value: c.id, label: c.name }));
  const it = id === "new" ? null : await db.galleryItem.findUnique({ where: { id } });
  if (id !== "new" && !it) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/gallery", label: "Gallery" }} title={it ? `Edit: ${it.title}` : "Add photo or video"} />
      <Card className="max-w-3xl">
        <GalleryItemForm
          categories={categories}
          values={it ? { id: it.id, type: it.type, title: it.title, caption: it.caption, altText: it.altText, categoryId: it.categoryId, imageUrl: it.imageUrl, videoUrl: it.videoUrl, published: it.published, sortOrder: it.sortOrder } : undefined}
        />
      </Card>
      {it && (
        <div className="mt-6 max-w-3xl">
          <ActionButton action={deleteGalleryItemAction} values={{ id: it.id }} variant="danger" confirm="Remove this item from the gallery? (The uploaded file stays in the media library.)">Remove from gallery</ActionButton>
        </div>
      )}
    </>
  );
}
