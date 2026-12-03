import { TZDate } from "@date-fns/tz";

export type SlotConfig = {
  timezone: string;
  workingDays: number[];
  dayStart: string; // "HH:MM"
  dayEnd: string; // "HH:MM"
  slotMinutes: number;
  bufferMinutes: number;
  minNoticeHours: number;
  maxDaysAhead: number;
  blockedDates: string[];
};

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** YYYY-MM-DD of an instant in the given time zone. */
export function dateKeyInZone(instant: Date, tz: string) {
  const d = new TZDate(instant.getTime(), tz);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Generates bookable slot start times (UTC Date objects) according to the business
 * working hours, expressed in the business time zone. Slots already taken (by ISO
 * string), in the past, or inside the minimum notice period are excluded.
 */
export function generateSlots(cfg: SlotConfig, now: Date, taken: Set<string> = new Set()): Date[] {
  const tz = cfg.timezone;
  const today = new TZDate(now.getTime(), tz);
  const startMin = toMinutes(cfg.dayStart);
  const endMin = toMinutes(cfg.dayEnd);
  const step = Math.max(10, cfg.slotMinutes + Math.max(0, cfg.bufferMinutes));
  const earliest = now.getTime() + cfg.minNoticeHours * 3600_000;
  const blocked = new Set(cfg.blockedDates);
  const result: Date[] = [];

  for (let offset = 0; offset <= cfg.maxDaysAhead; offset++) {
    const day = new TZDate(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12, 0, tz);
    const key = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    if (!cfg.workingDays.includes(day.getDay()) || blocked.has(key)) continue;

    for (let m = startMin; m + cfg.slotMinutes <= endMin; m += step) {
      const slot = new TZDate(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60, tz);
      const t = slot.getTime();
      if (t < earliest) continue;
      const utc = new Date(t);
      if (taken.has(utc.toISOString())) continue;
      result.push(utc);
    }
  }
  return result;
}

/** True when `start` is exactly one of the generated slots (ignoring whether it is taken). */
export function isValidSlot(cfg: SlotConfig, start: Date, now: Date) {
  const iso = start.toISOString();
  return generateSlots(cfg, now).some((s) => s.toISOString() === iso);
}
