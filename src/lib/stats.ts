import "server-only";
import { TZDate } from "@date-fns/tz";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";

export type Period = "day" | "week" | "month";
export type Bucket = { key: string; label: string; start: Date };

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: TZDate) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The last `count` day/week(Mon)/month buckets ending with the current one, in `tz`. */
export function buckets(period: Period, count: number, tz: string, now = new Date()): Bucket[] {
  const z = new TZDate(now.getTime(), tz);
  let cur: TZDate;
  if (period === "day") cur = new TZDate(z.getFullYear(), z.getMonth(), z.getDate(), 0, 0, tz);
  else if (period === "week") cur = new TZDate(z.getFullYear(), z.getMonth(), z.getDate() - ((z.getDay() + 6) % 7), 0, 0, tz);
  else cur = new TZDate(z.getFullYear(), z.getMonth(), 1, 0, 0, tz);

  const out: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d =
      period === "day"
        ? new TZDate(cur.getFullYear(), cur.getMonth(), cur.getDate() - i, 0, 0, tz)
        : period === "week"
          ? new TZDate(cur.getFullYear(), cur.getMonth(), cur.getDate() - i * 7, 0, 0, tz)
          : new TZDate(cur.getFullYear(), cur.getMonth() - i, 1, 0, 0, tz);
    const label =
      period === "month"
        ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: tz }).format(new Date(d.getTime() + 43200_000))
        : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz }).format(new Date(d.getTime() + 43200_000));
    out.push({ key: keyOf(d), label: period === "week" ? `w/c ${label}` : label, start: new Date(d.getTime()) });
  }
  return out;
}

type Table = "leads" | "demo_bookings" | "visitor_events";

/** Counts rows per bucket of "createdAt" in the given time zone. */
export async function countByPeriod(
  table: Table,
  period: Period,
  count: number,
  tz: string,
  extra: Prisma.Sql = Prisma.empty,
): Promise<{ label: string; key: string; value: number }[]> {
  const bs = buckets(period, count, tz);
  const since = bs[0].start;
  const tableSql = Prisma.raw(`"${table}"`);
  const deleted = table === "leads" ? Prisma.sql`AND "deletedAt" IS NULL` : Prisma.empty;
  const rows = await db.$queryRaw<{ k: string; c: number }[]>`
    SELECT to_char(date_trunc(${period}, ("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}), 'YYYY-MM-DD') AS k,
           count(*)::int AS c
    FROM ${tableSql}
    WHERE "createdAt" >= ${since} ${deleted} ${extra}
    GROUP BY 1`;
  const map = new Map(rows.map((r) => [r.k, Number(r.c)]));
  return bs.map((b) => ({ key: b.key, label: b.label, value: map.get(b.key) ?? 0 }));
}

export function pct(part: number, whole: number) {
  if (!whole) return "0%";
  const v = (part / whole) * 100;
  return `${v < 10 ? v.toFixed(1) : Math.round(v)}%`;
}
