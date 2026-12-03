"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Globe2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type SlotsResponse = { slots: string[]; timezone: string; slotMinutes: number };

function dateKey(iso: string, tz: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  } catch {
    return "Asia/Kolkata";
  }
}

export function useTimeZones() {
  return useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    } catch {
      return [];
    }
  }, []);
}

/**
 * Lists available demo slots grouped by day in the visitor's time zone, with the
 * business-time equivalent shown for clarity.
 */
export function SlotPicker({
  value,
  onChange,
  timezone,
  onTimezoneChange,
  error,
  refreshKey = 0,
}: {
  value: string;
  onChange: (iso: string) => void;
  timezone: string;
  onTimezoneChange: (tz: string) => void;
  error?: string;
  refreshKey?: number;
}) {
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [day, setDay] = useState<string>("");
  const zones = useTimeZones();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/bookings/slots", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: SlotsResponse) => {
        if (!cancelled) {
          setData(d);
          setFailed(false);
        }
      })
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of data?.slots ?? []) {
      const k = dateKey(s, timezone);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return map;
  }, [data, timezone]);

  const days = [...byDay.keys()];
  useEffect(() => {
    if (!days.length) return;
    if (value) {
      const k = dateKey(value, timezone);
      if (byDay.has(k)) return setDay(k);
    }
    if (!day || !byDay.has(day)) setDay(days[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byDay]);

  const dayLabel = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12));
    return {
      weekday: new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(dt),
      date: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(dt),
    };
  };
  const timeLabel = (iso: string, tz: string) =>
    new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz }).format(new Date(iso));

  const bizTz = data?.timezone ?? "Asia/Kolkata";
  const differentZone = timeLabel(new Date().toISOString(), timezone) !== timeLabel(new Date().toISOString(), bizTz);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="field-label !mb-0">Choose a date & time <span className="text-red-600">*</span></p>
        <label className="flex items-center gap-2 text-xs text-muted">
          <Globe2 className="h-4 w-4 shrink-0" aria-hidden />
          <span className="sr-only">Your time zone</span>
          <select className="field !min-h-9 !py-1 !text-sm sm:max-w-[16rem]" value={timezone} onChange={(e) => onTimezoneChange(e.target.value)}>
            {(zones.length ? zones : [timezone]).map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading available times…
        </div>
      ) : failed ? (
        <p className="mt-4 text-sm text-red-700">We could not load available times. Please refresh the page.</p>
      ) : days.length === 0 ? (
        <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-sm text-muted">
          No demo slots are open right now. Please send an enquiry or message us on WhatsApp and we will arrange a time with you.
        </p>
      ) : (
        <>
          <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Available dates">
            {days.map((k) => {
              const l = dayLabel(k);
              const active = k === day;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDay(k)}
                  className={cn(
                    "flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-xl border px-3 py-2.5 transition-colors",
                    active ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50",
                  )}
                >
                  <span className={cn("text-xs font-semibold uppercase", active ? "text-gold-300" : "text-muted")}>{l.weekday}</span>
                  <span className="mt-0.5 text-sm font-bold">{l.date}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Available times">
            {(byDay.get(day) ?? []).map((iso) => {
              const active = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange(iso)}
                  className={cn(
                    "rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors",
                    active ? "border-royal bg-royal text-white" : "border-line bg-white text-navy hover:border-royal",
                  )}
                >
                  {timeLabel(iso, timezone)}
                </button>
              );
            })}
          </div>
          {value && (
            <p className="mt-3 flex items-start gap-2 text-sm text-muted">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: timezone }).format(new Date(value))}{" "}
                ({timezone.replace(/_/g, " ")})
                {differentZone && <> · {timeLabel(value, bizTz)} India time (IST)</>} · {data?.slotMinutes ?? 30} minutes
              </span>
            </p>
          )}
        </>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
