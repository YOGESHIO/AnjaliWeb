import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, FileText, FolderOpen, Images, Plus } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads";
import { bookingStatusLabel } from "@/lib/bookings";
import { countByPeriod, pct } from "@/lib/stats";
import { formatDateShort, formatDateTime, startOfDayInZone } from "@/lib/dates";
import { formatLeadNumber } from "@/lib/utils";
import { BOOKING_TONES, Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/admin/ui";
import { ColumnChart, RankedBars } from "@/components/admin/Charts";

export const metadata: Metadata = { title: "Dashboard" };

const CLOSED = ["CONVERTED", "NOT_INTERESTED", "CLOSED"] as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string; passwordChanged?: string }> }) {
  const admin = await requireAdminPage("dashboard:view");
  const sp = await searchParams;
  const s = await getSettings();
  const tz = s.booking.timezone;
  const first = admin.name.split(" ")[0];
  const banner = (
    <>
      {sp.denied && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">You don&apos;t have access to that page.</p>}
      {sp.passwordChanged && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Your password has been updated.</p>}
    </>
  );

  if (!can(admin.role, "leads:view")) {
    const links = [
      { href: "/admin/content", label: "Edit page content", icon: FileText, perm: "content:edit" as const },
      { href: "/admin/courses", label: "Manage programs", icon: BookOpen, perm: "courses:edit" as const },
      { href: "/admin/gallery", label: "Update the gallery", icon: Images, perm: "media:edit" as const },
      { href: "/admin/media", label: "Upload photos & videos", icon: FolderOpen, perm: "media:edit" as const },
    ].filter((l) => can(admin.role, l.perm));
    return (
      <>
        <PageHeader title={`Welcome, ${first}`} description="Manage the website's content." />
        {banner}
        <div className="grid gap-3 sm:grid-cols-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="admin-card flex items-center gap-3 p-5 hover:shadow-sm">
              <l.icon className="h-5 w-5 text-gold-700" /> <span className="font-semibold">{l.label}</span>
              <ArrowRight className="ml-auto h-4 w-4 text-gray-400" />
            </Link>
          ))}
        </div>
      </>
    );
  }

  const now = new Date();
  const today = startOfDayInZone(now, tz);
  const active = { deletedAt: null };
  const [total, newLeads, todayCount, followUps, converted, bookingsUpcoming, bookingsConfirmed, bookingsPending, monthly, byCourse, recent, upcoming, dueFollowUps] =
    await Promise.all([
      db.lead.count({ where: active }),
      db.lead.count({ where: { ...active, status: "NEW" } }),
      db.lead.count({ where: { ...active, lastSubmittedAt: { gte: today } } }),
      db.lead.count({
        where: { ...active, OR: [{ status: "FOLLOW_UP" }, { nextFollowUpAt: { lte: now }, status: { notIn: [...CLOSED] } }] },
      }),
      db.lead.count({ where: { ...active, status: "CONVERTED" } }),
      db.demoBooking.count({ where: { startsAt: { gte: now }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } } }),
      db.demoBooking.count({ where: { startsAt: { gte: now }, status: { in: ["CONFIRMED", "RESCHEDULED"] } } }),
      db.demoBooking.count({ where: { startsAt: { gte: now }, status: "PENDING" } }),
      countByPeriod("leads", "month", 12, tz),
      db.lead.groupBy({ by: ["programInterest"], where: active, _count: { _all: true }, orderBy: { _count: { programInterest: "desc" } }, take: 8 }),
      db.lead.findMany({ where: active, orderBy: { lastSubmittedAt: "desc" }, take: 6, select: { id: true, fullName: true, leadNumber: true, programInterest: true, status: true, lastSubmittedAt: true } }),
      db.demoBooking.findMany({
        where: { startsAt: { gte: now }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } },
        orderBy: { startsAt: "asc" },
        take: 5,
        select: { id: true, fullName: true, startsAt: true, status: true, programInterest: true },
      }),
      db.lead.findMany({
        where: { ...active, nextFollowUpAt: { lte: new Date(now.getTime() + 86400_000) }, status: { notIn: [...CLOSED] } },
        orderBy: { nextFollowUpAt: "asc" },
        take: 5,
        select: { id: true, fullName: true, nextFollowUpAt: true, phone: true },
      }),
    ]);

  const thisMonth = monthly[monthly.length - 1]?.value ?? 0;
  const lastMonth = monthly[monthly.length - 2]?.value ?? 0;
  const tone = (st: string) => LEAD_STATUSES.find((x) => x.value === st)?.tone ?? "gray";

  return (
    <>
      <PageHeader
        title={`Welcome back, ${first}`}
        description={new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now)}
        actions={
          can(admin.role, "leads:edit") ? (
            <Link href="/admin/leads/new" className="admin-btn admin-btn-primary"><Plus className="h-4 w-4" /> Add lead</Link>
          ) : undefined
        }
      />
      {banner}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total leads" value={total.toLocaleString("en-IN")} href="/admin/leads" />
        <StatCard label="New leads" value={newLeads} hint="Not yet contacted" href="/admin/leads?status=NEW" />
        <StatCard label="Today's enquiries" value={todayCount} hint={`${thisMonth} this month · ${lastMonth} last month`} />
        <StatCard label="Pending follow-ups" value={followUps} hint="Follow-up status or date due" href="/admin/leads?followUp=due" />
        <StatCard label="Upcoming demos" value={bookingsUpcoming} hint={bookingsPending ? `${bookingsPending} awaiting approval` : "All approved"} href="/admin/bookings" />
        <StatCard label="Confirmed demos" value={bookingsConfirmed} hint="Upcoming, confirmed" href="/admin/bookings?tab=upcoming" />
        <StatCard label="Converted leads" value={converted} href="/admin/leads?status=CONVERTED" />
        <StatCard label="Conversion rate" value={pct(converted, total)} hint="Converted ÷ all leads" href={can(admin.role, "reports:view") ? "/admin/reports" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Enquiries per month" actions={can(admin.role, "reports:view") ? <Link href="/admin/reports" className="text-xs text-royal hover:underline">Reports</Link> : undefined}>
          <ColumnChart data={monthly} />
        </Card>
        <Card title="Enquiries by program">
          <RankedBars data={byCourse.map((r) => ({ label: r.programInterest ?? "Not specified", value: r._count._all }))} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Latest enquiries" actions={<Link href="/admin/leads" className="text-xs text-royal hover:underline">All leads</Link>} bodyClassName="p-0">
          {recent.length === 0 ? (
            <div className="p-5"><EmptyState title="No enquiries yet">Share the website to start receiving leads.</EmptyState></div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent.map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/leads/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{l.fullName}</p>
                      <p className="truncate text-xs text-gray-500">{formatLeadNumber(l.leadNumber)} · {l.programInterest ?? "General"} · {formatDateShort(l.lastSubmittedAt, tz)}</p>
                    </div>
                    <Badge tone={tone(l.status)}>{statusLabel(l.status)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Upcoming demo classes" actions={<Link href="/admin/bookings?view=calendar" className="text-xs text-royal hover:underline">Calendar</Link>} bodyClassName="p-0">
          {upcoming.length === 0 ? (
            <p className="flex items-center gap-2 px-5 py-6 text-sm text-gray-500"><CalendarCheck className="h-4 w-4" /> No upcoming demos.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {upcoming.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{b.fullName}</p>
                      <p className="truncate text-xs text-gray-500">{formatDateTime(b.startsAt, tz)}</p>
                    </div>
                    <Badge tone={BOOKING_TONES[b.status]}>{bookingStatusLabel(b.status)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Follow-ups due" actions={<Link href="/admin/leads?followUp=due" className="text-xs text-royal hover:underline">View all</Link>} bodyClassName="p-0">
          {dueFollowUps.length === 0 ? (
            <p className="px-5 py-6 text-sm text-gray-500">Nothing due. Set follow-up dates on leads to see reminders here.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {dueFollowUps.map((l) => {
                const overdue = l.nextFollowUpAt! < now;
                return (
                  <li key={l.id}>
                    <Link href={`/admin/leads/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{l.fullName}</p>
                        <p className={`text-xs ${overdue ? "font-semibold text-red-700" : "text-gray-500"}`}>
                          {overdue ? "Overdue · " : "Due · "}
                          {formatDateTime(l.nextFollowUpAt, tz)}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
