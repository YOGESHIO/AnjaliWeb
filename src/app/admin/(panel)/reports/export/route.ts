import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { buildReport, parseReportParams, REPORT_TYPES, type ReportType } from "@/lib/reports";
import { csvResponse, toCsv } from "@/lib/csv";
import { audit } from "@/lib/audit";

const HEADERS: Record<ReportType, string> = { trend: "Period", course: "Program", country: "Country", source: "Source", status: "Status" };

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || !can(admin.role, "reports:view")) return NextResponse.json({ ok: false }, { status: 403 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const type = (REPORT_TYPES as readonly string[]).includes(sp.type) ? (sp.type as ReportType) : "trend";
  const s = await getSettings();
  const tz = s.booking.timezone;
  const p = parseReportParams(sp, tz);
  const r = await buildReport(p, tz);
  const rows = type === "trend" ? r.trend.map((d) => [d.key, d.value]) : r[type].map((d) => [d.label, d.value]);
  await audit(admin.id, "EXPORT", "report", type, { period: p.period, from: p.fromInput, to: p.toInput });
  const name = type === "trend" ? `leads-${p.period}ly` : `leads-by-${type}-${p.fromInput}-to-${p.toInput}`;
  return csvResponse(toCsv([HEADERS[type], "Leads"], rows), `${name}.csv`);
}
