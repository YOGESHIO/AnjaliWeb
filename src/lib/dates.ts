import { TZDate } from "@date-fns/tz";

const pad = (n: number) => String(n).padStart(2, "0");

/** Parses "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" as a wall-clock time in `tz`. */
export function parseZonedInput(value: string, tz: string): Date | null {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0"] = m;
  const date = new TZDate(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), tz);
  const t = date.getTime();
  return Number.isFinite(t) ? new Date(t) : null;
}

/** Formats an instant as the value of an <input type="datetime-local"> in `tz`. */
export function toZonedInput(date: Date | null | undefined, tz: string, withTime = true): string {
  if (!date) return "";
  const d = new TZDate(date.getTime(), tz);
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return withTime ? `${day}T${pad(d.getHours())}:${pad(d.getMinutes())}` : day;
}

/** Start of the current day in `tz`, as an instant. */
export function startOfDayInZone(now: Date, tz: string): Date {
  const d = new TZDate(now.getTime(), tz);
  return new Date(new TZDate(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, tz).getTime());
}

export function formatDateShort(date: Date | null | undefined, tz: string): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(date: Date | null | undefined, tz: string): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
