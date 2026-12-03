import type { Metadata } from "next";
import Link from "next/link";
import { TZDate } from "@date-fns/tz";
import { CalendarDays, ChevronLeft, ChevronRight, List, Rss } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { getSettings } from "@/lib/settings";
import { bookingStatusLabel } from "@/lib/bookings";
import { countryName } from "@/lib/countries";
import { formatDateTime } from "@/lib/dates";
import { BOOKING_TONES, Badge, EmptyState, PageHeader, Pagination } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Demo bookings" };

const PAGE_SIZE = 25;
const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "pending", label: "Awaiting approval" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage("bookings:view");
  const sp = await searchParams;
  const s = await getSettings();
  const tz = s.booking.timezone;
  const view = sp.view === "calendar" ? "calendar" : "list";
  const feedConfigured = Boolean(process.env.CALENDAR_FEED_TOKEN && process.env.CALENDAR_FEED_TOKEN.length >= 16);

  return (
    <>
      <PageHeader
        title="Demo bookings"
        description={`Free demo class requests. Times are shown in the business time zone (${tz}).`}
        actions={
          <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-gray-200">
            <Link href="/admin/bookings" className={cn("admin-btn !min-h-8", view === "list" ? "bg-navy text-white" : "text-gray-700")}>
              <List className="h-4 w-4" /> List
            </Link>
            <Link href="/admin/bookings?view=calendar" className={cn("admin-btn !min-h-8", view === "calendar" ? "bg-navy text-white" : "text-gray-700")}>
              <CalendarDays className="h-4 w-4" /> Calendar
            </Link>
          </div>
        }
      />
      {view === "calendar" ? <CalendarView month={sp.month} tz={tz} /> : <ListView tab={sp.tab} page={Number(sp.page) || 1} tz={tz} />}
      <p className="mt-6 flex items-start gap-2 text-xs text-gray-500">
        <Rss className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {feedConfigured
          ? "Calendar sync is enabled: subscribe to your private feed URL (/api/calendar/<CALENDAR_FEED_TOKEN>) in Google Calendar, Outlook or Apple Calendar."
          : "Tip: set CALENDAR_FEED_TOKEN in the server environment to subscribe to bookings from Google Calendar, Outlook or Apple Calendar."}
      </p>
    </>
  );
}

async function ListView({ tab = "upcoming", page, tz }: { tab?: string; page: number; tz: string }) {
  const now = new Date();
  const active = TABS.some((t) => t.key === tab) ? tab : "upcoming";
  const where: Prisma.DemoBookingWhereInput =
    active === "upcoming"
      ? { startsAt: { gte: new Date(now.getTime() - 3600_000) }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED"] } }
      : active === "pending"
        ? { status: "PENDING", startsAt: { gte: now } }
        : active === "past"
          ? { startsAt: { lt: now }, status: { not: "CANCELLED" } }
          : active === "cancelled"
            ? { status: "CANCELLED" }
            : {};
  const asc = active === "upcoming" || active === "pending";
  const [bookings, total] = await Promise.all([
    db.demoBooking.findMany({ where, orderBy: { startsAt: asc ? "asc" : "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.demoBooking.count({ where }),
  ]);

  return (
    <>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/bookings?tab=${t.key}`}
            className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium", active === t.key ? "bg-navy text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50")}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {bookings.length === 0 ? (
        <EmptyState title="No bookings here">Demo bookings made on the website will appear here.</EmptyState>
      ) : (
        <>
          <div className="admin-card overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Visitor</th>
                  <th className="hidden md:table-cell">Program</th>
                  <th className="hidden sm:table-cell">Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap">
                      <Link href={`/admin/bookings/${b.id}`} className="font-semibold hover:text-royal">
                        {formatDateTime(b.startsAt, tz)}
                      </Link>
                      <div className="text-xs text-gray-500">{b.bookingRef}</div>
                    </td>
                    <td>
                      <div className="font-medium">{b.fullName}</div>
                      <div className="text-xs text-gray-500">
                        {countryName(b.country)}
                        {b.visitorTimezone !== tz ? ` · ${b.visitorTimezone}` : ""}
                      </div>
                    </td>
                    <td className="hidden max-w-[14rem] truncate md:table-cell">{b.programInterest ?? "General"}</td>
                    <td className="hidden sm:table-cell">{b.mode === "OFFLINE" ? "On-site" : "Online"}</td>
                    <td>
                      <Badge tone={BOOKING_TONES[b.status]}>{bookingStatusLabel(b.status)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination base="/admin/bookings" params={{ tab: active }} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </>
  );
}

async function CalendarView({ month, tz }: { month?: string; tz: string }) {
  const nowZ = new TZDate(Date.now(), tz);
  const m = month?.match(/^(\d{4})-(\d{2})$/);
  const year = m ? Number(m[1]) : nowZ.getFullYear();
  const mon = m ? Number(m[2]) - 1 : nowZ.getMonth();
  const first = new TZDate(year, mon, 1, 0, 0, tz);
  const next = new TZDate(year, mon + 1, 1, 0, 0, tz);
  const prev = new TZDate(year, mon - 1, 1, 0, 0, tz);

  const bookings = await db.demoBooking.findMany({
    where: { startsAt: { gte: new Date(first.getTime()), lt: new Date(next.getTime()) }, status: { not: "CANCELLED" } },
    orderBy: { startsAt: "asc" },
    select: { id: true, startsAt: true, fullName: true, status: true },
  });

  const byDay = new Map<number, typeof bookings>();
  for (const b of bookings) {
    const d = new TZDate(b.startsAt.getTime(), tz).getDate();
    byDay.set(d, [...(byDay.get(d) ?? []), b]);
  }

  const daysInMonth = new TZDate(year, mon + 1, 0, 12, 0, tz).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const isThisMonth = nowZ.getFullYear() === year && nowZ.getMonth() === mon;
  const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  const title = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: tz }).format(new Date(first.getTime() + 12 * 3600_000));

  return (
    <div className="admin-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <Link href={`/admin/bookings?view=calendar&month=${prev.getFullYear()}-${pad(prev.getMonth() + 1)}`} className="admin-btn admin-btn-secondary" aria-label="Previous month">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-semibold">{title}</h2>
        <Link href={`/admin/bookings?view=calendar&month=${next.getFullYear()}-${pad(next.getMonth() + 1)}`} className="admin-btn admin-btn-secondary" aria-label="Next month">
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          const items = day ? byDay.get(day) ?? [] : [];
          const today = isThisMonth && day === nowZ.getDate();
          return (
            <div key={i} className={cn("min-h-[5.5rem] border-b border-r border-gray-100 p-1.5 text-xs sm:min-h-[7rem]", !day && "bg-gray-50/60", (i + 1) % 7 === 0 && "border-r-0")}>
              {day && (
                <>
                  <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full font-semibold", today ? "bg-royal text-white" : "text-gray-700")}>{day}</span>
                  <ul className="mt-1 space-y-1">
                    {items.slice(0, 4).map((b) => (
                      <li key={b.id}>
                        <Link
                          href={`/admin/bookings/${b.id}`}
                          className={cn(
                            "block truncate rounded px-1.5 py-0.5 font-medium",
                            b.status === "PENDING" ? "bg-amber-100 text-amber-900" : b.status === "COMPLETED" ? "bg-blue-50 text-blue-800" : "bg-green-100 text-green-900",
                          )}
                          title={`${b.fullName} – ${bookingStatusLabel(b.status)}`}
                        >
                          <span className="hidden sm:inline">{timeFmt.format(b.startsAt)} </span>
                          {b.fullName.split(" ")[0]}
                        </Link>
                      </li>
                    ))}
                    {items.length > 4 && <li className="px-1.5 text-gray-500">+{items.length - 4} more</li>}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4 px-4 py-3 text-xs text-gray-600">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-100" /> Pending</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-green-100" /> Confirmed / rescheduled</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-blue-50 ring-1 ring-blue-100" /> Completed</span>
      </div>
    </div>
  );
}
