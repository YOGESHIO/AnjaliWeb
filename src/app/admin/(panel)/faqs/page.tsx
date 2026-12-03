import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "FAQs" };

export default async function FaqsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdminPage("content:edit");
  const { saved } = await searchParams;
  const faqs = await db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], include: { course: { select: { title: true, sortOrder: true } } } });
  const groups = new Map<string, typeof faqs>();
  for (const f of faqs) {
    const g = f.course ? `Program: ${f.course.title}` : `General – ${f.category}`;
    groups.set(g, [...(groups.get(g) ?? []), f]);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) => (a.startsWith("General") === b.startsWith("General") ? a.localeCompare(b) : a.startsWith("General") ? -1 : 1));
  return (
    <>
      <PageHeader
        title="FAQs"
        description="Frequently asked questions. General FAQs appear on the homepage and contact page; program FAQs appear on their program page."
        actions={<Link href="/admin/faqs/new" className="admin-btn admin-btn-primary"><Plus className="h-4 w-4" /> Add FAQ</Link>}
      />
      {saved && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">FAQ saved.</p>}
      {faqs.length === 0 ? (
        <EmptyState title="No FAQs yet" />
      ) : (
        <div className="space-y-6">
          {ordered.map(([group, items]) => (
            <Card key={group} title={group} bodyClassName="p-0">
              <ul className="divide-y divide-gray-100">
                {items.map((f) => (
                  <li key={f.id}>
                    <Link href={`/admin/faqs/${f.id}`} className="block px-5 py-3 hover:bg-gray-50">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        {f.question} {!f.published && <Badge>Hidden</Badge>}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-sm text-gray-500">{f.answer}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
