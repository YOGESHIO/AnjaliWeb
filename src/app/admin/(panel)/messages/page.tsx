import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/dates";
import { formatLeadNumber } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Pagination } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { markAllMessagesReadAction, markMessageReadAction } from "../../_actions/leads";

export const metadata: Metadata = { title: "Messages" };
const PAGE_SIZE = 20;

export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage("leads:view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const unreadOnly = sp.filter === "unread";
  const where = unreadOnly ? { readAt: null } : {};
  const [messages, total, unread, s] = await Promise.all([
    db.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { lead: { select: { id: true, leadNumber: true, deletedAt: true } } },
    }),
    db.contactMessage.count({ where }),
    db.contactMessage.count({ where: { readAt: null } }),
    getSettings(),
  ]);
  const tz = s.booking.timezone;

  return (
    <>
      <PageHeader
        title="Contact messages"
        description="Messages sent through the Contact page. Each message is also linked to a lead."
        actions={unread > 0 ? <ActionButton action={markAllMessagesReadAction}>Mark all read</ActionButton> : undefined}
      />
      <div className="mb-4 flex gap-1.5">
        <Link href="/admin/messages" className={`rounded-full px-3 py-1.5 text-sm font-medium ${!unreadOnly ? "bg-navy text-white" : "bg-white ring-1 ring-gray-200"}`}>All</Link>
        <Link href="/admin/messages?filter=unread" className={`rounded-full px-3 py-1.5 text-sm font-medium ${unreadOnly ? "bg-navy text-white" : "bg-white ring-1 ring-gray-200"}`}>
          Unread <span className="opacity-70">{unread}</span>
        </Link>
      </div>
      {messages.length === 0 ? (
        <EmptyState title={unreadOnly ? "No unread messages" : "No messages yet"} />
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`admin-card p-4 ${m.readAt ? "" : "border-l-4 border-l-gold"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {m.name} {!m.readAt && <Badge tone="amber">New</Badge>}
                  </p>
                  <p className="text-xs text-gray-500">
                    {[m.phone, m.email].filter(Boolean).join(" · ")} · {formatDateTime(m.createdAt, tz)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.lead && !m.lead.deletedAt && (
                    <Link href={`/admin/leads/${m.lead.id}`} className="admin-btn admin-btn-secondary">
                      Lead {formatLeadNumber(m.lead.leadNumber)}
                    </Link>
                  )}
                  <ActionButton action={markMessageReadAction} values={{ id: m.id, unread: m.readAt ? "1" : "" }}>
                    {m.readAt ? "Mark unread" : "Mark read"}
                  </ActionButton>
                </div>
              </div>
              {m.subject && <p className="mt-3 text-sm font-semibold">{m.subject}</p>}
              <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
      <Pagination base="/admin/messages" params={{ filter: sp.filter }} page={page} pageSize={PAGE_SIZE} total={total} />
    </>
  );
}
