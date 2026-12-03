"use client";

import { useState } from "react";
import { CalendarClock, Loader2, Video, XCircle } from "lucide-react";
import { SlotPicker } from "./SlotPicker";

type B = { ref: string; name: string; status: string; startsAt: string; timezone: string; program: string; mode: string; meetingLink: string | null };

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Awaiting confirmation", cls: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Confirmed", cls: "bg-green-100 text-green-800" },
  RESCHEDULED: { label: "Rescheduled", cls: "bg-blue-100 text-blue-800" },
  COMPLETED: { label: "Completed", cls: "bg-slate-100 text-slate-700" },
  CANCELLED: { label: "Cancelled", cls: "bg-red-100 text-red-800" },
};

export function ManageBooking({ token, booking }: { token: string; booking: B }) {
  const [b, setB] = useState(booking);
  const [mode, setMode] = useState<"view" | "reschedule" | "cancel">("view");
  const [slot, setSlot] = useState("");
  const [tz, setTz] = useState(booking.timezone);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const editable = b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "RESCHEDULED";
  const s = STATUS[b.status] ?? { label: b.status, cls: "bg-slate-100" };

  async function act(body: object) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/bookings/manage/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setMsg({ ok: false, text: data.message || "Something went wrong." });
        if (res.status === 409) {
          setSlot("");
          setRefresh((r) => r + 1);
        }
        return;
      }
      setB((x) => ({ ...x, status: data.status, startsAt: data.startsAt ?? x.startsAt, timezone: tz }));
      setMode("view");
      setMsg({ ok: true, text: data.status === "CANCELLED" ? "Your booking has been cancelled." : "Your booking has been rescheduled. A confirmation email is on its way." });
    } finally {
      setBusy(false);
    }
  }

  const when = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: b.timezone }).format(new Date(b.startsAt));

  return (
    <div className="mt-8 space-y-5">
      {msg && (
        <p className={`rounded-xl px-4 py-3 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`} role="status">
          {msg.text}
        </p>
      )}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Reference <strong className="text-navy">{b.ref}</strong>
          </p>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.cls}`}>{s.label}</span>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-muted">Date & time</dt>
            <dd className="mt-1 font-semibold text-navy">{when}</dd>
            <dd className="text-xs text-muted">{b.timezone.replace(/_/g, " ")}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-muted">Program</dt>
            <dd className="mt-1 font-semibold text-navy">{b.program}</dd>
            <dd className="text-xs text-muted">{b.mode === "OFFLINE" ? "In person (Bhopal)" : "Online"}</dd>
          </div>
        </dl>
        {b.meetingLink && (
          <a href={b.meetingLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
            <Video className="h-4 w-4" /> Join meeting
          </a>
        )}
        {editable && mode === "view" && (
          <div className="mt-6 flex flex-col gap-2 border-t border-line pt-6 sm:flex-row">
            <button className="btn btn-outline" onClick={() => setMode("reschedule")}>
              <CalendarClock className="h-4 w-4" /> Reschedule
            </button>
            <button className="btn text-red-700 hover:bg-red-50" onClick={() => setMode("cancel")}>
              <XCircle className="h-4 w-4" /> Cancel booking
            </button>
          </div>
        )}
      </div>

      {mode === "reschedule" && (
        <div className="card p-6 sm:p-8">
          <SlotPicker value={slot} onChange={setSlot} timezone={tz} onTimezoneChange={setTz} refreshKey={refresh} />
          <div className="mt-6 flex gap-2">
            <button className="btn btn-primary" disabled={!slot || busy} onClick={() => act({ action: "reschedule", slot })}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Confirm new time
            </button>
            <button className="btn btn-outline" onClick={() => setMode("view")}>
              Back
            </button>
          </div>
        </div>
      )}

      {mode === "cancel" && (
        <div className="card p-6 sm:p-8">
          <p className="font-semibold text-navy">Are you sure you want to cancel this demo?</p>
          <p className="mt-1 text-sm text-muted">You can always book another time later.</p>
          <div className="mt-5 flex gap-2">
            <button className="btn bg-red-600 text-white hover:bg-red-700" disabled={busy} onClick={() => act({ action: "cancel" })}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Yes, cancel
            </button>
            <button className="btn btn-outline" onClick={() => setMode("view")}>
              Keep booking
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
