"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect, ATextarea, MediaUrlField, ObjectListEditor } from "@/components/admin/Fields";
import { saveCourseAction } from "../../_actions/content";

export type CourseValues = {
  id?: string;
  title?: string;
  slug?: string;
  shortTitle?: string | null;
  variant?: string;
  icon?: string;
  tagline?: string;
  summary?: string;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  description?: string;
  audience?: string[];
  topics?: Record<string, string>[];
  outcomes?: string[];
  features?: string[];
  benefits?: Record<string, string>[];
  transformation?: Record<string, string>[];
  ctaLabel?: string;
  imageUrl?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  active?: boolean;
  showOnHome?: boolean;
  sortOrder?: number;
};

const VARIANTS = [
  { value: "STANDARD", label: "Standard program page" },
  { value: "SCHOOL", label: "School students (parent/guardian form)" },
  { value: "ONE_TO_ONE", label: "One-to-one coaching" },
  { value: "PERSONALITY", label: "Personality development" },
  { value: "CORPORATE", label: "Corporate (proposal request form)" },
  { value: "EXECUTIVE", label: "Executive (premium, private consultation form)" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 border-t border-gray-100 pt-5 first:border-0 first:pt-0">
      <legend className="mb-1 text-sm font-bold uppercase tracking-wide text-gray-500">{title}</legend>
      {children}
    </fieldset>
  );
}

export function CourseForm({ values = {}, icons }: { values?: CourseValues; icons: string[] }) {
  return (
    <ActionForm action={saveCourseAction} submitLabel={values.id ? "Save program" : "Create program"} className="space-y-6">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <AField name="title" label="Program title" required defaultValue={values.title} />
          <AField name="shortTitle" label="Short title (menus)" defaultValue={values.shortTitle} />
          <AField name="slug" label="URL slug" defaultValue={values.slug} help="The page address: /programs/your-slug. Leave empty to generate from the title." />
          <ASelect name="variant" label="Page type" options={VARIANTS} defaultValue={values.variant ?? "STANDARD"} />
          <ASelect name="icon" label="Icon" options={icons.map((i) => ({ value: i, label: i }))} defaultValue={values.icon ?? "BookOpen"} />
          <AField name="sortOrder" label="Display order" type="number" defaultValue={values.sortOrder ?? 0} />
        </div>
        <div className="flex flex-wrap gap-6">
          <ACheckbox name="active" label="Active (visible on the website)" defaultChecked={values.active ?? true} />
          <ACheckbox name="showOnHome" label="Show on homepage" defaultChecked={values.showOnHome ?? true} />
        </div>
      </Section>
      <Section title="Card & hero">
        <AField name="tagline" label="Tagline" required defaultValue={values.tagline} />
        <ATextarea name="summary" label="Card summary" required rows={2} defaultValue={values.summary} />
        <AField name="heroTitle" label="Page headline (optional)" defaultValue={values.heroTitle} />
        <ATextarea name="heroSubtitle" label="Page sub-headline (optional)" rows={2} defaultValue={values.heroSubtitle} />
        <AField name="ctaLabel" label="Main button label" defaultValue={values.ctaLabel ?? "Book a Free Demo"} />
        <MediaUrlField name="imageUrl" label="Program image" defaultValue={values.imageUrl} />
      </Section>
      <Section title="Page content">
        <ATextarea name="description" label="Overview" required rows={6} defaultValue={values.description} />
        <ATextarea name="audience" label="Who it's for (one per line)" rows={4} defaultValue={values.audience?.join("\n")} />
        <ObjectListEditor
          name="topics"
          label="Curriculum / modules"
          addLabel="Add module"
          fields={[
            { name: "title", label: "Module title", type: "text" },
            { name: "description", label: "Description", type: "textarea" },
          ]}
          defaultValue={values.topics}
        />
        <ATextarea name="outcomes" label="Learning outcomes (one per line)" rows={4} defaultValue={values.outcomes?.join("\n")} help="Describe what learners work towards – avoid guarantees." />
        <ATextarea name="features" label="Key features (one per line)" rows={4} defaultValue={values.features?.join("\n")} />
        <ObjectListEditor
          name="benefits"
          label="Benefits (optional)"
          addLabel="Add benefit"
          fields={[
            { name: "title", label: "Benefit", type: "text" },
            { name: "description", label: "Description", type: "textarea" },
          ]}
          defaultValue={values.benefits}
        />
        <ObjectListEditor
          name="transformation"
          label="Learning journey: from → to (optional)"
          help="Learning objectives, e.g. “Hesitate to speak up” → “Share ideas clearly in meetings”. Avoid promises."
          addLabel="Add row"
          fields={[
            { name: "from", label: "From", type: "text" },
            { name: "to", label: "To", type: "text" },
          ]}
          defaultValue={values.transformation}
        />
      </Section>
      <Section title="SEO">
        <AField name="seoTitle" label="Meta title" defaultValue={values.seoTitle} help="About 50–60 characters. Leave empty to use the program title." maxLength={120} />
        <ATextarea name="seoDescription" label="Meta description" rows={2} defaultValue={values.seoDescription} help="About 150–160 characters. Leave empty to use the card summary." />
      </Section>
    </ActionForm>
  );
}
