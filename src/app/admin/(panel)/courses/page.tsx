import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { CourseIcon } from "@/components/ui/Icon";
import { toggleCourseAction } from "../../_actions/content";

export const metadata: Metadata = { title: "Programs" };

export default async function CoursesPage() {
  await requireAdminPage("courses:edit");
  const courses = await db.course.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: { _count: { select: { leads: { where: { deletedAt: null } }, bookings: true } } },
  });
  return (
    <>
      <PageHeader
        title="Programs"
        description="Courses and training programs shown on the website. Each program has its own page and enquiry form."
        actions={<Link href="/admin/courses/new" className="admin-btn admin-btn-primary"><Plus className="h-4 w-4" /> New program</Link>}
      />
      {courses.length === 0 ? (
        <EmptyState title="No programs yet" />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {courses.map((c) => (
            <li key={c.id} className="admin-card flex gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <CourseIcon name={c.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/courses/${c.id}`} className="font-semibold hover:text-royal">{c.title}</Link>
                  {c.active ? <Badge tone="green">Live</Badge> : <Badge>Hidden</Badge>}
                  {!c.showOnHome && c.active && <Badge tone="slate">Not on homepage</Badge>}
                </div>
                <p className="mt-0.5 truncate text-sm text-gray-500">{c.tagline}</p>
                <p className="mt-1 text-xs text-gray-500">
                  Order {c.sortOrder} · {c._count.leads} leads · {c._count.bookings} demo bookings
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/admin/courses/${c.id}`} className="admin-btn admin-btn-secondary">Edit</Link>
                  <ActionButton action={toggleCourseAction} values={{ id: c.id }}>{c.active ? "Hide" : "Publish"}</ActionButton>
                  {c.active && (
                    <a href={`/programs/${c.slug}`} target="_blank" rel="noopener" className="admin-btn admin-btn-secondary">
                      <ExternalLink className="h-4 w-4" /> View
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
