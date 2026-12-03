"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, Loader2 } from "lucide-react";
import { useSite } from "@/components/site/SiteProvider";
import { Field, Honeypot, PhoneInput, CountrySelect, guessCountry } from "./FormBits";
import { SlotPicker, browserTimeZone } from "./SlotPicker";
import type { CourseOption } from "./EnquiryForm";

type Result = { reference: string; startsAt: string; status: string; manageUrl: string };

export function BookingForm({ courses, defaultCourseSlug }: { courses: CourseOption[]; defaultCourseSlug?: string }) {
  const { attribution, track, settings } = useSite();
  const startedAt = useRef(Date.now());
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [refreshKey, setRefreshKey] = useState(0);
  const [v, setV] = useState({
    fullName: "",
    phone: "",
    email: "",
    country: "IN",
    courseSlug: defaultCourseSlug ?? "",
    slot: "",
    mode: "ONLINE" as "ONLINE" | "OFFLINE",
    message: "",
    isMinor: false,
    guardianName: "",
    consent: false,
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "error" | "done">("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    setTimezone(browserTimeZone());
    setV((x) => ({ ...x, country: guessCountry() }));
  }, []);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((x) => ({ ...x, [k]: val }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k as string]: "" }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!v.slot) {
      setErrors((x) => ({ ...x, slot: "Please choose an available time slot." }));
      return;
    }
    setStatus("submitting");
    setMessage("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, timezone, startedAt: startedAt.current, pagePath: location.pathname, ...attribution() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setResult(data);
        setStatus("done");
        track("BOOKING_SUBMIT", v.courseSlug || "general");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (res.status === 409) {
        set("slot", "");
        setRefreshKey((k) => k + 1);
      }
      setErrors(data.errors ?? {});
      setMessage(data.message || "Please check the highlighted fields.");
      setStatus("error");
    } catch {
      setMessage("We could not complete your booking. Please check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "done" && result) {
    const when = new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(result.startsAt));
    return (
      <div className="card p-6 text-center sm:p-10" role="status" aria-live="polite">
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
        <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
          {result.status === "CONFIRMED" ? "Your free demo is confirmed!" : "Your free demo request is received!"}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted">
          <strong className="text-navy">{when}</strong> ({timezone.replace(/_/g, " ")})
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Booking reference <strong className="text-navy">{result.reference}</strong>.{" "}
          {result.status === "CONFIRMED"
            ? "A confirmation has been sent to your email."
            : `${settings.founderName}'s team will confirm your slot shortly by email or WhatsApp.`}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <a href={result.manageUrl} className="btn btn-outline">
            View or change booking
          </a>
          <Link href="/programs" className="btn btn-navy">
            Explore programs
          </Link>
        </div>
        <p className="mt-4 text-xs text-muted">Save the “View or change booking” link – you can use it to reschedule or cancel.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="card relative space-y-6 p-5 sm:p-8">
      <Honeypot value={v.website} onChange={(x) => set("website", x)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Interested program" name="b-course" error={errors.courseSlug}>
          <select id="b-course" className="field" value={v.courseSlug} onChange={(e) => set("courseSlug", e.target.value)}>
            <option value="">Not sure yet – help me choose</option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Online or offline?" name="b-mode" error={errors.mode}>
          <select id="b-mode" className="field" value={v.mode} onChange={(e) => set("mode", e.target.value as "ONLINE" | "OFFLINE")}>
            <option value="ONLINE">Online (live video call)</option>
            <option value="OFFLINE">Offline / in person (Bhopal)</option>
          </select>
        </Field>
      </div>

      <div className="rounded-2xl border border-line bg-cream p-4 sm:p-5">
        <SlotPicker value={v.slot} onChange={(x) => set("slot", x)} timezone={timezone} onTimezoneChange={setTimezone} error={errors.slot} refreshKey={refreshKey} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="b-name" error={errors.fullName} required>
          <input id="b-name" className="field" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" aria-invalid={Boolean(errors.fullName) || undefined} maxLength={120} />
        </Field>
        <Field label="Email" name="b-email" error={errors.email} required hint="Your confirmation is sent here.">
          <input id="b-email" type="email" inputMode="email" className="field" value={v.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" aria-invalid={Boolean(errors.email) || undefined} maxLength={160} />
        </Field>
        <Field label="Mobile / WhatsApp number" name="b-phone" error={errors.phone} required>
          <PhoneInput id="b-phone" country={v.country} onCountryChange={(x) => set("country", x)} value={v.phone} onChange={(x) => set("phone", x)} error={errors.phone} />
        </Field>
        <Field label="Country" name="b-country" error={errors.country} required>
          <CountrySelect id="b-country" value={v.country} onChange={(x) => set("country", x)} invalid={Boolean(errors.country)} />
        </Field>
        <Field label="Anything you would like Anjali to know? (optional)" name="b-message" error={errors.message} className="sm:col-span-2">
          <textarea id="b-message" className="field" rows={3} value={v.message} onChange={(e) => set("message", e.target.value)} maxLength={2000} placeholder="e.g. I want to prepare for job interviews" />
        </Field>
      </div>

      <div className="space-y-3 text-sm">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={v.isMinor} onChange={(e) => set("isMinor", e.target.checked)} />
          <span className="text-muted">The demo is for a student under 18 (a parent/guardian is booking).</span>
        </label>
        {v.isMinor && (
          <Field label="Parent / guardian name" name="b-guardian" error={errors.guardianName} required>
            <input id="b-guardian" className="field" value={v.guardianName} onChange={(e) => set("guardianName", e.target.value)} maxLength={120} />
          </Field>
        )}
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={v.consent} onChange={(e) => set("consent", e.target.checked)} aria-invalid={Boolean(errors.consent) || undefined} />
          <span className="text-muted">
            I agree to be contacted about this demo booking{v.isMinor ? " and confirm I am the parent/guardian of the student" : ""}, and I have read the{" "}
            <Link href="/privacy-policy" target="_blank" className="font-semibold text-royal underline">
              Privacy Policy
            </Link>
            . <span className="text-red-600">*</span>
          </span>
        </label>
        {errors.consent && <p className="field-error">{errors.consent}</p>}
      </div>

      {status === "error" && message && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {message}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" className="btn btn-primary" disabled={status === "submitting"}>
          {status === "submitting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
          {status === "submitting" ? "Booking…" : "Book My Free Demo"}
        </button>
        <p className="text-xs text-muted">100% free · No payment required · Reschedule anytime</p>
      </div>
    </form>
  );
}
