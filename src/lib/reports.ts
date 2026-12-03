import "server-only";
import { db } from "@/lib/db";
import { LEAD_STATUSES, sourceLabel } from "@/lib/leads";
import { countryName } from "@/lib/countries";
import { countByPeriod, type Period } from "@/lib/stats";
import { parseZonedInput, startOfDayInZone, toZonedInput } from "@/lib/dates";

export const PERIODS: Record<Period, { label: string; count: number }> = {
  day: { label: "Daily (last 30 days)", count: 30 },
  week: { label: "Weekly (last 12 weeks)", count: 12 },
  month: { label: "Monthly (last 12 months)", count: 12 },
};

export type ReportParams = { period: Period; from: Date; to: Date; fromInput: string; toInput: string };

export function parseReportParams(sp: Record<string, string | undefined>, tz: string): ReportParams {
  const period: Period = sp.period === "day" || sp.period === "week" ? sp.period : "month";
  const today = startOfDayInZone(new Date(), tz);
  const defaultFrom = new Date(today.getTime() - 89 * 86400_000);
  const from = (sp.from && parseZonedInput(sp.from, tz)) || defaultFrom;
  const toStart = (sp.to && parseZonedInput(sp.to, tz)) || today;
  return { period, from, to: new Date(toStart.getTime() + 86400_000), fromInput: toZonedInput(from, tz, false), toInput: toZonedInput(toStart, tz, false) };
}

export async function buildReport(p: ReportParams, tz: string) {
  const range = { deletedAt: null, createdAt: { gte: p.from, lt: p.to } };
  const [trend, byCourse, byCountry, bySource, byStatus, total, withBooking, bookings] = await Promise.all([
    countByPeriod("leads", p.period, PERIODS[p.period].count, tz),
    db.lead.groupBy({ by: ["programInterest"], where: range, _count: { _all: true } }),
    db.lead.groupBy({ by: ["country"], where: range, _count: { _all: true } }),
    db.lead.groupBy({ by: ["source"], where: range, _count: { _all: true } }),
    db.lead.groupBy({ by: ["status"], where: range, _count: { _all: true } }),
    db.lead.count({ where: range }),
    db.lead.count({ where: { ...range, bookings: { some: {} } } }),
    db.demoBooking.groupBy({ by: ["status"], where: { createdAt: { gte: p.from, lt: p.to } }, _count: { _all: true } }),
  ]);

  const sortDesc = (a: { value: number }, b: { value: number }) => b.value - a.value;
  const statusMap = new Map(byStatus.map((r) => [r.status, r._count._all]));
  const converted = statusMap.get("CONVERTED") ?? 0;
  const bookingMap = new Map(bookings.map((r) => [r.status, r._count._all]));
  const bookingTotal = bookings.reduce((a, r) => a + r._count._all, 0);

  return {
    trend,
    course: byCourse.map((r) => ({ label: r.programInterest ?? "Not specified", value: r._count._all })).sort(sortDesc),
    country: byCountry.map((r) => ({ label: r.country ? countryName(r.country) : "Unknown", value: r._count._all })).sort(sortDesc),
    source: bySource.map((r) => ({ label: sourceLabel(r.source), value: r._count._all })).sort(sortDesc),
    status: LEAD_STATUSES.map((s) => ({ label: s.label, value: statusMap.get(s.value) ?? 0 })),
    total,
    converted,
    withBooking,
    bookingTotal,
    bookingCompleted: bookingMap.get("COMPLETED") ?? 0,
    bookingCancelled: bookingMap.get("CANCELLED") ?? 0,
  };
}

export const REPORT_TYPES = ["trend", "course", "country", "source", "status"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
