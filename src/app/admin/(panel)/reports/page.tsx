import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { buildReport, parseReportParams, PERIODS } from "@/lib/reports";
import { pct } from "@/lib/stats";
import { Card, PageHeader, StatCard } from "@/components/admin/ui";
import { ColumnChart, RankedBars } from "@/components/admin/Charts";

export const metadata: Metadata = { title: "Reports" };

function ExportLink({ type, qs }: { type: string; qs: string }) {
  return (
    <a href={`/admin/reports/export?type=${type}&${qs}`} className="inline-flex items-center gap-1 text-xs text-royal hover:underline">
      <Download className="h-3.5 w-3.5" /> CSV
    </a>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage("reports:view");
  const sp = await searchParams;
  const s = await getSettings();
  const tz = s.booking.timezone;
  const p = parseReportParams(sp, tz);
  const r = await buildReport(p, tz);
  const qs = new URLSearchParams({ period: p.period, from: p.fromInput, to: p.toInput }).toString();

  return (
    <>
      <PageHeader title="Reports" description="Lead volumes, sources and conversions. Breakdowns use the selected date range; the trend uses the selected period." />
      <form method="get" className="admin-card mb-6 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label htmlFor="period" className="admin-label">Trend</label>
          <select id="period" name="period" defaultValue={p.period} className="admin-input">
            {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="admin-label">From</label>
          <input id="from" type="date" name="from" defaultValue={p.fromInput} className="admin-input" />
        </div>
        <div>
          <label htmlFor="to" className="admin-label">To</label>
          <input id="to" type="date" name="to" defaultValue={p.toInput} className="admin-input" />
        </div>
        <button className="admin-btn admin-btn-primary">Update</button>
      </form>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Leads in range" value={r.total.toLocaleString("en-IN")} />
        <StatCard label="Booked a demo" value={r.withBooking} hint={`${pct(r.withBooking, r.total)} of leads`} />
        <StatCard label="Converted" value={r.converted} hint={`${pct(r.converted, r.total)} conversion rate`} />
        <StatCard label="Demo bookings" value={r.bookingTotal} hint={`${r.bookingCompleted} completed · ${r.bookingCancelled} cancelled`} />
      </div>

      <Card className="mt-6" title={`Leads – ${PERIODS[p.period].label.toLowerCase()}`} actions={<ExportLink type="trend" qs={qs} />}>
        <ColumnChart data={r.trend} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Leads by program" actions={<ExportLink type="course" qs={qs} />}><RankedBars data={r.course} /></Card>
        <Card title="Leads by country" actions={<ExportLink type="country" qs={qs} />}><RankedBars data={r.country.slice(0, 12)} /></Card>
        <Card title="Leads by source" actions={<ExportLink type="source" qs={qs} />}><RankedBars data={r.source} /></Card>
        <Card title="Lead conversion (current status)" actions={<ExportLink type="status" qs={qs} />}>
          <table className="w-full text-sm">
            <tbody>
              {r.status.map((st) => (
                <tr key={st.label} className="border-b border-gray-100 last:border-0">
                  <td className="py-2 text-gray-700">{st.label}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{st.value}</td>
                  <td className="w-16 py-2 text-right text-xs text-gray-500 tabular-nums">{pct(st.value, r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
