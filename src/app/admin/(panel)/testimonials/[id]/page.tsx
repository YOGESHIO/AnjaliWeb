import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { TestimonialForm } from "../TestimonialForm";
import { deleteTestimonialAction } from "../../../_actions/content";

export const metadata: Metadata = { title: "Testimonial" };

export default async function TestimonialEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("content:edit");
  const { id } = await params;
  const courses = (await db.course.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } })).map((c) => ({ value: c.id, label: c.title }));
  const t = id === "new" ? null : await db.testimonial.findUnique({ where: { id } });
  if (id !== "new" && !t) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/testimonials", label: "Testimonials" }} title={t ? `Edit: ${t.name}` : "Add testimonial"} />
      <Card className="max-w-3xl">
        <TestimonialForm
          courses={courses}
          values={
            t
              ? { id: t.id, name: t.name, designation: t.designation, quote: t.quote, rating: t.rating, photoUrl: t.photoUrl, videoUrl: t.videoUrl, courseId: t.courseId, isSample: t.isSample, published: t.published, sortOrder: t.sortOrder }
              : undefined
          }
        />
      </Card>
      {t && (
        <div className="mt-6 max-w-3xl">
          <ActionButton action={deleteTestimonialAction} values={{ id: t.id }} variant="danger" confirm="Delete this testimonial?">Delete testimonial</ActionButton>
        </div>
      )}
    </>
  );
}
