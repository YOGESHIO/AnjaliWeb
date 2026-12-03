import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/dates";
import { EmptyState, PageHeader, Pagination } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Activity log" };
const PAGE_SIZE = 50;

const ENTITY_LINK: Record<string, (id: string) => string> = {
  lead: (id) => `/admin/leads/${id}`,
  booking: (id) => `/admin/bookings/${id}`,
  course: (id) => `/admin/courses/${id}`,
  testimonial: (id) => `/admin/testimonials/${id}`,
  faq: (id) => `/admin/faqs/${id}`,
  gallery_item: (id) => `/admin/gallery/${id}`,
  content: (id) => `/admin/content/${encodeURIComponent(id)}`,
  settings: (id) => `/admin/settings?tab=${id}`,
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage("audit:view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.AuditLogWhereInput = {
    ...(sp.admin ? { adminId: sp.admin } : {}),
    ...(sp.entity ? { entity: sp.entity } : {}),
    ...(sp.action ? { action: sp.action } : {}),
  };
  const [logs, total, admins, entities, s] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { admin: { select: { name: true, email: true } } } }),
    db.auditLog.count({ where }),
    db.admin.findMany({ select: { id: true, name: true } }),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true } }),
    getSettings(),
  ]);
  const tz = s.booking.timezone;

  return (
    <>
      <PageHeader title="Activity log" description="A record of sign-ins and changes made in the dashboard. Kept for accountability and security." />
      <form method="get" className="admin-card mb-4 flex flex-wrap gap-3 p-4">
        <select name="admin" defaultValue={sp.admin ?? ""} className="admin-input !w-auto" aria-label="User">
          <option value="">All users</option>
          {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select name="entity" defaultValue={sp.entity ?? ""} className="admin-input !w-auto" aria-label="Area">
          <option value="">All areas</option>
          {entities.map((e) => <option key={e.entity} value={e.entity}>{e.entity.replace(/_/g, " ")}</option>)}
        </select>
        <button className="admin-btn admin-btn-primary">Filter</button>
        {(sp.admin || sp.entity || sp.action) && <Link href="/admin/audit" className="admin-btn admin-btn-secondary">Clear</Link>}
      </form>
      {logs.length === 0 ? (
        <EmptyState title="No activity recorded" />
      ) : (
        <div className="admin-card overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>When</th>
                <th>User</th>
                <th>Action</th>
                <th>Item</th>
                <th className="hidden md:table-cell">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const link = l.entityId && ENTITY_LINK[l.entity] && !["DELETE", "PURGE"].includes(l.action) ? ENTITY_LINK[l.entity](l.entityId) : null;
                return (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap text-gray-600">{formatDateTime(l.createdAt, tz)}</td>
                    <td>{l.admin?.name ?? <span className="text-gray-400">System / deleted user</span>}</td>
                    <td><span className="font-mono text-xs font-semibold">{l.action}</span></td>
                    <td className="whitespace-nowrap">
                      {l.entity.replace(/_/g, " ")}
                      {link && <> · <Link href={link} className="text-royal hover:underline">open</Link></>}
                    </td>
                    <td className="hidden max-w-md truncate font-mono text-xs text-gray-500 md:table-cell">{l.details ? JSON.stringify(l.details) : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination base="/admin/audit" params={{ admin: sp.admin, entity: sp.entity, action: sp.action }} page={page} pageSize={PAGE_SIZE} total={total} />
    </>
  );
}
