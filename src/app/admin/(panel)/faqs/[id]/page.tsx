import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { FaqForm } from "../FaqForm";
import { deleteFaqAction } from "../../../_actions/content";

export const metadata: Metadata = { title: "FAQ" };

export default async function FaqEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("content:edit");
  const { id } = await params;
  const courses = (await db.course.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } })).map((c) => ({ value: c.id, label: `Program: ${c.title}` }));
  const f = id === "new" ? null : await db.faq.findUnique({ where: { id } });
  if (id !== "new" && !f) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/faqs", label: "FAQs" }} title={f ? "Edit FAQ" : "Add FAQ"} />
      <Card className="max-w-3xl">
        <FaqForm courses={courses} values={f ? { id: f.id, question: f.question, answer: f.answer, category: f.category, courseId: f.courseId, published: f.published, sortOrder: f.sortOrder } : undefined} />
      </Card>
      {f && (
        <div className="mt-6 max-w-3xl">
          <ActionButton action={deleteFaqAction} values={{ id: f.id }} variant="danger" confirm="Delete this FAQ?">Delete FAQ</ActionButton>
        </div>
      )}
    </>
  );
}
