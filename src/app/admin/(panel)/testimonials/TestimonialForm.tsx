"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect, ATextarea, MediaUrlField } from "@/components/admin/Fields";
import { saveTestimonialAction } from "../../_actions/content";

export type TestimonialValues = {
  id?: string;
  name?: string;
  designation?: string | null;
  quote?: string;
  rating?: number | null;
  photoUrl?: string | null;
  videoUrl?: string | null;
  courseId?: string | null;
  isSample?: boolean;
  published?: boolean;
  sortOrder?: number;
};

export function TestimonialForm({ values = {}, courses }: { values?: TestimonialValues; courses: { value: string; label: string }[] }) {
  return (
    <ActionForm action={saveTestimonialAction} submitLabel={values.id ? "Save testimonial" : "Add testimonial"} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <AField name="name" label="Student / client name" required defaultValue={values.name} />
        <AField name="designation" label="Profile or designation" defaultValue={values.designation} placeholder="e.g. Software Engineer, Pune" />
      </div>
      <ATextarea name="quote" label="Written feedback" required rows={5} defaultValue={values.quote} help="Publish only genuine feedback, with the person's permission." />
      <div className="grid gap-4 sm:grid-cols-3">
        <ASelect
          name="rating"
          label="Rating (optional)"
          options={[{ value: "", label: "No rating" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` }))]}
          defaultValue={values.rating ? String(values.rating) : ""}
        />
        <ASelect name="courseId" label="Program" options={[{ value: "", label: "All programs" }, ...courses]} defaultValue={values.courseId ?? ""} />
        <AField name="sortOrder" label="Display order" type="number" defaultValue={values.sortOrder ?? 0} />
      </div>
      <MediaUrlField name="photoUrl" label="Photo (optional)" defaultValue={values.photoUrl} />
      <MediaUrlField name="videoUrl" label="Video testimonial (optional)" kind="video" defaultValue={values.videoUrl} />
      <div className="space-y-2">
        <ACheckbox name="published" label="Published" defaultChecked={values.published ?? true} />
        <ACheckbox name="isSample" label="This is a sample placeholder" help="Sample testimonials are clearly labelled “Sample” on the website. Untick only for genuine feedback." defaultChecked={values.isSample ?? false} />
      </div>
    </ActionForm>
  );
}
