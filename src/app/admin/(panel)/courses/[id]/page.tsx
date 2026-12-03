import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { asTopics, asTransformation } from "@/lib/public-data";
import { COURSE_ICONS } from "@/components/ui/Icon";
import { Card, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { CourseForm } from "../CourseForm";
import { deleteCourseAction } from "../../../_actions/content";

export const metadata: Metadata = { title: "Edit program" };

export default async function CourseEditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdminPage("courses:edit");
  const { id } = await params;
  const { created } = await searchParams;
  const icons = Object.keys(COURSE_ICONS);

  if (id === "new") {
    return (
      <>
        <PageHeader back={{ href: "/admin/courses", label: "Programs" }} title="New program" />
        <Card className="max-w-4xl"><CourseForm icons={icons} /></Card>
      </>
    );
  }

  const c = await db.course.findUnique({ where: { id } });
  if (!c) notFound();
  return (
    <>
      <PageHeader
        back={{ href: "/admin/courses", label: "Programs" }}
        title={c.title}
        description={`/programs/${c.slug}`}
        actions={c.active ? <a href={`/programs/${c.slug}`} target="_blank" rel="noopener" className="admin-btn admin-btn-secondary">View page</a> : undefined}
      />
      {created && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Program created.</p>}
      <Card className="max-w-4xl">
        <CourseForm
          icons={icons}
          values={{
            id: c.id,
            title: c.title,
            slug: c.slug,
            shortTitle: c.shortTitle,
            variant: c.variant,
            icon: c.icon,
            tagline: c.tagline,
            summary: c.summary,
            heroTitle: c.heroTitle,
            heroSubtitle: c.heroSubtitle,
            description: c.description,
            audience: c.audience,
            topics: asTopics(c.topics),
            outcomes: c.outcomes,
            features: c.features,
            benefits: asTopics(c.benefits),
            transformation: asTransformation(c.transformation),
            ctaLabel: c.ctaLabel,
            imageUrl: c.imageUrl,
            seoTitle: c.seoTitle,
            seoDescription: c.seoDescription,
            active: c.active,
            showOnHome: c.showOnHome,
            sortOrder: c.sortOrder,
          }}
        />
      </Card>
      <div className="admin-card mt-6 max-w-4xl p-4">
        <p className="text-sm font-semibold">Delete program</p>
        <p className="mb-3 mt-1 text-xs text-gray-500">Only possible when no leads or bookings are linked. Otherwise, hide the program instead.</p>
        <ActionButton action={deleteCourseAction} values={{ id: c.id }} variant="danger" confirm={`Delete "${c.title}" permanently?`}>Delete program</ActionButton>
      </div>
    </>
  );
}
