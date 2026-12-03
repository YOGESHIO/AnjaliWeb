import { db } from "@/lib/db";
import { countryName } from "@/lib/countries";
import { formatDateTime } from "@/lib/dates";
import { Card, DefinitionList } from "@/components/admin/ui";

const EVENT_LABEL: Record<string, string> = {
  PAGE_VIEW: "Viewed",
  CTA_CLICK: "Clicked",
  WHATSAPP_CLICK: "WhatsApp click",
  CALL_CLICK: "Call click",
  EMAIL_CLICK: "Email click",
  FORM_SUBMIT: "Submitted enquiry",
  BOOKING_SUBMIT: "Booked demo",
};

/**
 * Website activity of this lead, available only when the visitor accepted analytics cookies
 * before enquiring (a pseudonymous id links their visits to the enquiry they chose to submit).
 */
export async function VisitorJourney({ visitorId, tz }: { visitorId: string | null; tz: string }) {
  if (!visitorId) {
    return (
      <Card title="Visitor journey">
        <p className="text-sm text-gray-500">
          Not available – this visitor did not accept analytics cookies (or enquired before accepting), so their browsing is not linked to the enquiry.
        </p>
      </Card>
    );
  }
  const [events, total] = await Promise.all([
    db.visitorEvent.findMany({ where: { visitorId }, orderBy: { createdAt: "asc" }, take: 200 }),
    db.visitorEvent.count({ where: { visitorId } }),
  ]);
  if (!events.length) return null;
  const first = events[0];
  const last = events[events.length - 1];
  const views = events.filter((e) => e.type === "PAGE_VIEW");
  const days = new Set(events.map((e) => formatDateTime(e.createdAt, tz).split(",")[0])).size;
  const topPages = [...views.reduce((m, e) => m.set(e.path, (m.get(e.path) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <Card title="Visitor journey">
      <DefinitionList
        rows={[
          ["First visit", formatDateTime(first.createdAt, tz)],
          ["Last activity", formatDateTime(last.createdAt, tz)],
          ["Came from", first.utmSource ? `Campaign: ${first.utmSource}` : first.referrerHost ?? "Direct / search / app"],
          ["Device", first.device ? first.device[0].toUpperCase() + first.device.slice(1) : null],
          ["Country", first.country ? countryName(first.country) : null],
          ["Activity", `${views.length} page view${views.length === 1 ? "" : "s"} on ${days} day${days === 1 ? "" : "s"}${total > events.length ? ` (${total} events in total)` : ""}`],
          ["Most viewed", topPages.map(([p, c]) => `${p} (${c})`).join("\n")],
        ]}
      />
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium text-gray-700">Show timeline</summary>
        <ol className="mt-3 max-h-80 space-y-1.5 overflow-y-auto">
          {events.map((e) => (
            <li key={e.id} className="flex gap-3 text-xs">
              <span className="w-36 shrink-0 text-gray-500">{formatDateTime(e.createdAt, tz)}</span>
              <span className="text-gray-800">
                {EVENT_LABEL[e.type] ?? e.type} <span className="font-mono">{e.path}</span>
                {e.label ? <span className="text-gray-500"> · {e.label}</span> : null}
              </span>
            </li>
          ))}
        </ol>
      </details>
      <p className="mt-3 text-xs text-gray-400">Shown because the visitor accepted analytics cookies. No IP address is stored.</p>
    </Card>
  );
}
