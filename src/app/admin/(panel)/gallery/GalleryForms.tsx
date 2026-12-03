"use client";

import { useState } from "react";
import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect, MediaUrlField } from "@/components/admin/Fields";
import { deleteGalleryCategoryAction, saveGalleryCategoryAction, saveGalleryItemAction } from "../../_actions/content";

export type GalleryValues = {
  id?: string;
  type?: "IMAGE" | "VIDEO";
  title?: string;
  caption?: string | null;
  altText?: string | null;
  categoryId?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  published?: boolean;
  sortOrder?: number;
};

export function GalleryItemForm({ values = {}, categories }: { values?: GalleryValues; categories: { value: string; label: string }[] }) {
  const [type, setType] = useState<"IMAGE" | "VIDEO">(values.type ?? "IMAGE");
  return (
    <ActionForm action={saveGalleryItemAction} submitLabel={values.id ? "Save item" : "Add to gallery"} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <fieldset>
        <legend className="admin-label">Type</legend>
        <div className="flex gap-4 text-sm">
          {(["IMAGE", "VIDEO"] as const).map((t) => (
            <label key={t} className="flex items-center gap-2">
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} /> {t === "IMAGE" ? "Photo" : "Video"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <AField name="title" label="Title" required defaultValue={values.title} />
        <ASelect name="categoryId" label="Category" options={[{ value: "", label: "Uncategorised" }, ...categories]} defaultValue={values.categoryId ?? ""} />
      </div>
      {type === "VIDEO" && <MediaUrlField name="videoUrl" label="Video" kind="video" defaultValue={values.videoUrl} />}
      <MediaUrlField name="imageUrl" label={type === "VIDEO" ? "Thumbnail image (optional for YouTube)" : "Photo"} defaultValue={values.imageUrl} />
      <AField name="altText" label="Alt text" defaultValue={values.altText} help="Describe what is in the photo, e.g. “Anjali leading a group discussion with college students”." />
      <AField name="caption" label="Caption (optional)" defaultValue={values.caption} />
      <div className="grid gap-4 sm:grid-cols-2">
        <AField name="sortOrder" label="Display order" type="number" defaultValue={values.sortOrder ?? 0} />
        <div className="flex items-end pb-2"><ACheckbox name="published" label="Published" defaultChecked={values.published ?? true} /></div>
      </div>
    </ActionForm>
  );
}

export function CategoryManager({ categories }: { categories: { id: string; name: string; sortOrder: number; count: number }[] }) {
  return (
    <div className="space-y-3">
      {categories.map((c) => (
        <div key={c.id} className="flex flex-wrap items-end gap-2">
          <ActionForm action={saveGalleryCategoryAction} inlineStatus submitLabel="Save" submitClassName="admin-btn-secondary" className="flex flex-1 flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={c.id} />
            <input name="name" defaultValue={c.name} className="admin-input min-w-0 flex-1" aria-label="Category name" />
            <input name="sortOrder" type="number" defaultValue={c.sortOrder} className="admin-input !w-20" aria-label="Order" />
          </ActionForm>
          <ActionButton action={deleteGalleryCategoryAction} values={{ id: c.id }} variant="danger" confirm={`Delete category "${c.name}"? Its ${c.count} item(s) will become uncategorised.`}>
            Delete
          </ActionButton>
        </div>
      ))}
      <ActionForm action={saveGalleryCategoryAction} resetOnSuccess inlineStatus submitLabel="Add category" className="flex flex-wrap items-end gap-2 border-t border-gray-100 pt-3">
        <input name="name" placeholder="New category name" className="admin-input min-w-0 flex-1" aria-label="New category name" required />
        <input name="sortOrder" type="number" defaultValue={categories.length} className="admin-input !w-20" aria-label="Order" />
      </ActionForm>
    </div>
  );
}
