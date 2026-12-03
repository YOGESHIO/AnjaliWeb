import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { getSettings } from "@/lib/settings";
import { countryName } from "@/lib/countries";
import { countByPeriod, pct } from "@/lib/stats";
import { Card, PageHeader, StatCard } from "@/components/admin/ui";
import { ColumnChart, RankedBars } from "@/components/admin/Charts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Visitor analytics" };

const RANGES = [7, 30, 90] as const;
const EVENT_LABELS: Record<string, string> = {
  CTA_CLICK: "Button clicks (CTAs)",
  WHATSAPP_CLICK: "WhatsApp clicks",
  CALL_CLICK: "Call clicks",
  EMAIL_CLICK: "Email clicks",
  FORM_SUBMIT: "Enquiry forms submitted",
  BOOKING_SUBMIT: "Demo bookings submitted",
};

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdminPage("reports:view");
  const { days: daysRaw } = await searchParams;
  const days = RANGES.find((d) => String(d) === daysRaw) ?? 30;
  const s = await getSettings();
  const tz = s.booking.timezone;
  const since = new Date(Date.now() - days * 86400_000);
  const inRange = { createdAt: { gte: since } };
  const views = { ...inRange, type: "PAGE_VIEW" };

  const [pageViews, uniqueRows, byType, topPages, referrers, devices, countries, trend, consents, programViews] = await Promise.all([
    db.visitorEvent.count({ where: views }),
    db.$queryRaw<{ c: number }[]>`SELECT count(DISTINCT "visitorId")::int AS c FROM "visitor_events" WHERE "createdAt" >= ${since} AND "visitorId" IS NOT NULL`,
    db.visitorEvent.groupBy({ by: ["type"], where: { ...inRange, type: { not: "PAGE_VIEW" } }, _count: { _all: true } }),
    db.visitorEvent.groupBy({ by: ["path"], where: views, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 10 }),
    db.visitorEvent.groupBy({ by: ["referrerHost"], where: { ...views, referrerHost: { not: null } }, _count: { _all: true }, orderBy: { _count: { referrerHost: "desc" } }, take: 8 }),
    db.visitorEvent.groupBy({ by: ["device"], where: views, _count: { _all: true } }),
    db.visitorEvent.groupBy({ by: ["country"], where: { ...views, country: { not: null } }, _count: { _all: true }, orderBy: { _count: { country: "desc" } }, take: 8 }),
    countByPeriod("visitor_events", "day", Math.min(days, 30), tz, Prisma.sql`AND "type" = 'PAGE_VIEW'`),
    db.cookieConsent.groupBy({ by: ["action"], where: inRange, _count: { _all: true } }),
    db.visitorEvent.groupBy({ by: ["path"], where: { ...views, path: { startsWith: "/programs/" } }, _count: { _all: true }, orderBy: { _count: { path: "desc" } }, take: 8 }),
  ]);

  const unique = Number(uniqueRows[0]?.c ?? 0);
  const typeMap = new Map(byType.map((r) => [r.type, r._count._all]));
  const forms = typeMap.get("FORM_SUBMIT") ?? 0;
  const bookingsSubmitted = typeMap.get("BOOKING_SUBMIT") ?? 0;
  const consentTotal = consents.reduce((a, r) => a + r._count._all, 0);
  const consentMap = new Map(consents.map((r) => [r.action, r._count._all]));

  return (
    <>
      <PageHeader
        title="Visitor analytics"
        description="Privacy-friendly, first-party statistics. No IP addresses or personal details are stored."
        actions={
          <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-gray-200">
            {RANGES.map((d) => (
              <Link key={d} href={`/admin/analytics?days=${d}`} className={cn("admin-btn !min-h-8", d === days ? "bg-navy text-white" : "text-gray-700")}>
                {d} days
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Page views" value={pageViews.toLocaleString("en-IN")} />
        <StatCard label="Unique visitors" value={unique.toLocaleString("en-IN")} hint="Only visitors who accepted analytics cookies" />
        <StatCard label="Enquiry conversion" value={pct(forms, pageViews)} hint={`${forms} enquiries per ${pageViews} page views`} />
        <StatCard label="Demo booking conversion" value={pct(bookingsSubmitted, pageViews)} hint={`${bookingsSubmitted} bookings per ${pageViews} page views`} />
      </div>

      <Card className="mt-6" title={`Page views per day (last ${Math.min(days, 30)} days)`}>
        <ColumnChart data={trend} unit="page views" />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Conversion actions">
          <RankedBars data={Object.entries(EVENT_LABELS).map(([k, label]) => ({ label, value: typeMap.get(k) ?? 0 }))} unit="clicks" emptyText="No clicks recorded yet" />
        </Card>
        <Card title="Most visited pages">
          <RankedBars data={topPages.map((r) => ({ label: r.path, value: r._count._all }))} unit="views" />
        </Card>
        <Card title="Program interest (program page views)">
          <RankedBars data={programViews.map((r) => ({ label: r.path.replace("/programs/", ""), value: r._count._all }))} unit="views" />
        </Card>
        <Card title="Traffic sources (referring websites)">
          <RankedBars data={referrers.map((r) => ({ label: r.referrerHost!, value: r._count._all }))} unit="views" emptyText="No referrals yet – direct and search visits without a referrer are not listed" />
        </Card>
        <Card title="Devices">
          <RankedBars data={devices.map((r) => ({ label: (r.device ?? "unknown").replace(/^./, (c) => c.toUpperCase()), value: r._count._all })).sort((a, b) => b.value - a.value)} unit="views" />
        </Card>
        <Card title="Countries">
          <RankedBars data={countries.map((r) => ({ label: countryName(r.country), value: r._count._all }))} unit="views" emptyText="Country data is available when hosted on Vercel or behind Cloudflare" />
        </Card>
        <Card title="Cookie consent choices">
          {consentTotal === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No consent choices recorded yet</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {[["ACCEPT_ALL", "Accepted all"], ["REJECT_ALL", "Rejected non-essential"], ["CUSTOM", "Customised"], ["UPDATE", "Changed preferences"], ["WITHDRAW", "Withdrew consent"]].map(([k, l]) => (
                  <tr key={k} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 text-gray-700">{l}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{consentMap.get(k) ?? 0}</td>
                    <td className="w-16 py-2 text-right text-xs text-gray-500">{pct(consentMap.get(k) ?? 0, consentTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <p className="mt-6 flex items-start gap-2 text-xs text-gray-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Page views and clicks are counted for all visitors without identifying them. Unique visitors are counted only for visitors who accepted analytics cookies, so the
        real number is higher. Bots and admin pages are excluded. For deeper analysis, add a Google Analytics 4 ID in Settings › Analytics (loaded only with consent).
      </p>
    </>
  );
}
