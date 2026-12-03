"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect, ATextarea } from "@/components/admin/Fields";
import { saveFaqAction } from "../../_actions/content";

export type FaqValues = { id?: string; question?: string; answer?: string; category?: string; courseId?: string | null; published?: boolean; sortOrder?: number };

export function FaqForm({ values = {}, courses }: { values?: FaqValues; courses: { value: string; label: string }[] }) {
  return (
    <ActionForm action={saveFaqAction} submitLabel={values.id ? "Save FAQ" : "Add FAQ"} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <AField name="question" label="Question" required defaultValue={values.question} />
      <ATextarea name="answer" label="Answer" required rows={5} defaultValue={values.answer} />
      <div className="grid gap-4 sm:grid-cols-3">
        <ASelect name="courseId" label="Show on" options={[{ value: "", label: "General FAQ (homepage / contact)" }, ...courses]} defaultValue={values.courseId ?? ""} />
        <AField name="category" label="Category (general FAQs)" defaultValue={values.category ?? "general"} help="e.g. general, booking, online, corporate" />
        <AField name="sortOrder" label="Display order" type="number" defaultValue={values.sortOrder ?? 0} />
      </div>
      <ACheckbox name="published" label="Published" defaultChecked={values.published ?? true} />
    </ActionForm>
  );
}
