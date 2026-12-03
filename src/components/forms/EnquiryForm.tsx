"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useSite } from "@/components/site/SiteProvider";
import { TrackedLink } from "@/components/site/Tracking";
import { whatsappLink, whatsappMessageFor } from "@/lib/whatsapp";
import { Field, Honeypot, PhoneInput, guessCountry } from "./FormBits";
import { cn } from "@/lib/utils";

export type FormVariant = "general" | "school" | "corporate" | "executive" | "contact";
export type CourseOption = { slug: string; title: string };

const TIMES = ["Morning (8 AM – 12 PM)", "Afternoon (12 – 4 PM)", "Evening (4 – 8 PM)", "Weekends", "Flexible"];
const CLASSES = ["6", "7", "8", "9", "10", "11", "12"];
const EMPLOYEES = ["1–10", "11–50", "51–200", "201–500", "501–1000", "1000+"];
export const CORPORATE_PROGRAMS = [
  "Business English Communication",
  "Employee Communication Skills",
  "Professional Email & Meeting Etiquette",
  "Presentation Skills",
  "Team Communication",
  "Leadership Development",
  "Workplace Confidence",
  "Client Handling & Professional Communication",
];

type Values = {
  fullName: string;
  phone: string;
  email: string;
  country: string;
  courseSlug: string;
  mode: "" | "ONLINE" | "OFFLINE" | "EITHER";
  preferredTime: string;
  message: string;
  subject: string;
  studentName: string;
  studentClass: string;
  guardianName: string;
  guardianConsent: boolean;
  companyName: string;
  designation: string;
  employeeCount: string;
  requirements: string[];
  consent: boolean;
  marketingConsent: boolean;
  website: string;
};

export function EnquiryForm({
  variant = "general",
  courses = [],
  defaultCourseSlug,
  submitLabel,
  title,
  description,
  className,
  compact = false,
}: {
  variant?: FormVariant;
  courses?: CourseOption[];
  defaultCourseSlug?: string;
  submitLabel?: string;
  title?: string;
  description?: string;
  className?: string;
  compact?: boolean;
}) {
  const { settings, attribution, track } = useSite();
  const startedAt = useRef(Date.now());
  const [values, setValues] = useState<Values>({
    fullName: "",
    phone: "",
    email: "",
    country: "IN",
    courseSlug: defaultCourseSlug ?? "",
    mode: "",
    preferredTime: "",
    message: "",
    subject: "",
    studentName: "",
    studentClass: "",
    guardianName: "",
    guardianConsent: false,
    companyName: "",
    designation: "",
    employeeCount: "",
    requirements: [],
    consent: false,
    marketingConsent: false,
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    setValues((v) => ({ ...v, country: guessCountry() }));
  }, []);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key as string]) setErrors((e) => ({ ...e, [key as string]: "" }));
  };

  const id = (n: string) => `${variant}-${n}`;
  const isSchool = variant === "school";
  const isCorporate = variant === "corporate";
  const isExecutive = variant === "executive";
  const isContact = variant === "contact";
  const showProgram = !isCorporate && !isExecutive && courses.length > 0 && !defaultCourseSlug;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setServerMessage("");
    const course = courses.find((c) => c.slug === values.courseSlug);
    const payload = {
      formType: variant,
      fullName: isSchool ? values.guardianName : values.fullName,
      phone: values.phone,
      email: values.email,
      country: values.country,
      courseSlug: values.courseSlug,
      programInterest: course?.title ?? "",
      mode: values.mode || undefined,
      preferredTime: values.preferredTime,
      message: values.message,
      subject: values.subject,
      studentName: values.studentName,
      studentClass: values.studentClass,
      guardianName: values.guardianName,
      guardianConsent: values.guardianConsent,
      companyName: values.companyName,
      designation: values.designation,
      employeeCount: values.employeeCount,
      trainingRequirements: values.requirements.join(", "),
      consent: values.consent,
      marketingConsent: values.marketingConsent,
      website: values.website,
      startedAt: startedAt.current,
      pagePath: location.pathname,
      ...attribution(),
    };
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus("success");
        setReference(data.reference ?? "");
        track("FORM_SUBMIT", `${variant}${values.courseSlug ? `:${values.courseSlug}` : ""}`);
        return;
      }
      if (data.errors) {
        const mapped: Record<string, string> = { ...data.errors };
        if (isSchool && mapped.fullName) mapped.guardianName = mapped.fullName;
        setErrors(mapped);
      }
      setServerMessage(data.message || "Please check the highlighted fields and try again.");
      setStatus("error");
    } catch {
      setServerMessage("We could not send your enquiry. Please check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "success") {
    const course = courses.find((c) => c.slug === values.courseSlug);
    const wa = whatsappLink(settings.whatsapp, whatsappMessageFor(settings.whatsappDefaultMessage, course?.title));
    return (
      <div className={cn("card p-6 text-center sm:p-8", className)} role="status" aria-live="polite">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
        <h3 className="mt-4 text-2xl font-semibold">Thank you! Your enquiry is received.</h3>
        <p className="mt-2 text-muted">
          {settings.founderName} or our team will contact you shortly
          {reference ? (
            <>
              {" "}
              – your reference is <strong className="text-navy">{reference}</strong>
            </>
          ) : null}
          .
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {!isCorporate && (
            <Link href={`/book-demo${values.courseSlug ? `?program=${values.courseSlug}` : ""}`} className="btn btn-primary">
              Book your free demo now
            </Link>
          )}
          {wa && (
            <TrackedLink href={wa} event="WHATSAPP_CLICK" label="form-success" className="btn btn-outline">
              Chat on WhatsApp
            </TrackedLink>
          )}
        </div>
      </div>
    );
  }

  const gridCols = compact ? "" : "sm:grid-cols-2";

  return (
    <form onSubmit={onSubmit} noValidate className={cn("card relative p-5 sm:p-7", className)} aria-describedby={title ? undefined : undefined}>
      {title && <h3 className="text-2xl font-semibold">{title}</h3>}
      {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      <Honeypot value={values.website} onChange={(v) => set("website", v)} />

      <div className={cn("grid gap-4", title || description ? "mt-5" : "", gridCols)}>
        {isSchool && (
          <>
            <Field label="Student's name" name={id("studentName")} error={errors.studentName} required>
              <input id={id("studentName")} className="field" value={values.studentName} onChange={(e) => set("studentName", e.target.value)} aria-invalid={Boolean(errors.studentName) || undefined} autoComplete="off" maxLength={120} />
            </Field>
            <Field label="Class" name={id("studentClass")} error={errors.studentClass}>
              <select id={id("studentClass")} className="field" value={values.studentClass} onChange={(e) => set("studentClass", e.target.value)}>
                <option value="">Select class</option>
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    Class {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Parent / guardian name" name={id("guardianName")} error={errors.guardianName} required>
              <input id={id("guardianName")} className="field" value={values.guardianName} onChange={(e) => set("guardianName", e.target.value)} aria-invalid={Boolean(errors.guardianName) || undefined} autoComplete="name" maxLength={120} />
            </Field>
          </>
        )}

        {isCorporate && (
          <Field label="Company name" name={id("companyName")} error={errors.companyName} required>
            <input id={id("companyName")} className="field" value={values.companyName} onChange={(e) => set("companyName", e.target.value)} aria-invalid={Boolean(errors.companyName) || undefined} autoComplete="organization" maxLength={160} />
          </Field>
        )}

        {!isSchool && (
          <Field label={isCorporate ? "Contact person" : "Full name"} name={id("fullName")} error={errors.fullName} required>
            <input id={id("fullName")} className="field" value={values.fullName} onChange={(e) => set("fullName", e.target.value)} aria-invalid={Boolean(errors.fullName) || undefined} autoComplete="name" maxLength={120} />
          </Field>
        )}

        {(isCorporate || isExecutive) && (
          <Field label="Designation" name={id("designation")} error={errors.designation}>
            <input id={id("designation")} className="field" value={values.designation} onChange={(e) => set("designation", e.target.value)} autoComplete="organization-title" maxLength={120} />
          </Field>
        )}
        {isExecutive && (
          <Field label="Company / organisation" name={id("companyName")} error={errors.companyName}>
            <input id={id("companyName")} className="field" value={values.companyName} onChange={(e) => set("companyName", e.target.value)} autoComplete="organization" maxLength={160} />
          </Field>
        )}

        <Field label={isSchool ? "Parent's mobile number" : "Phone / WhatsApp number"} name={id("phone")} error={errors.phone} required>
          <PhoneInput id={id("phone")} country={values.country} onCountryChange={(v) => set("country", v)} value={values.phone} onChange={(v) => set("phone", v)} error={errors.phone} />
        </Field>

        <Field
          label={isCorporate ? "Business email" : isSchool ? "Parent's email" : "Email address"}
          name={id("email")}
          error={errors.email}
          required={isCorporate}
        >
          <input id={id("email")} type="email" inputMode="email" className="field" value={values.email} onChange={(e) => set("email", e.target.value)} aria-invalid={Boolean(errors.email) || undefined} autoComplete="email" maxLength={160} />
        </Field>

        {isCorporate && (
          <Field label="Number of employees to train" name={id("employeeCount")} error={errors.employeeCount}>
            <select id={id("employeeCount")} className="field" value={values.employeeCount} onChange={(e) => set("employeeCount", e.target.value)}>
              <option value="">Select</option>
              {EMPLOYEES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
        )}

        {showProgram && (
          <Field label="Interested program" name={id("courseSlug")} error={errors.courseSlug}>
            <select id={id("courseSlug")} className="field" value={values.courseSlug} onChange={(e) => set("courseSlug", e.target.value)}>
              <option value="">Not sure yet – please advise</option>
              {courses.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.title}
                </option>
              ))}
            </select>
          </Field>
        )}

        {isContact && (
          <Field label="Subject" name={id("subject")} error={errors.subject}>
            <input id={id("subject")} className="field" value={values.subject} onChange={(e) => set("subject", e.target.value)} maxLength={150} />
          </Field>
        )}

        {!isContact && (
          <Field label={isCorporate ? "Preferred training mode" : "Online or offline?"} name={id("mode")} error={errors.mode}>
            <select id={id("mode")} className="field" value={values.mode} onChange={(e) => set("mode", e.target.value as Values["mode"])}>
              <option value="">Select</option>
              <option value="ONLINE">{isCorporate ? "Online workshops" : "Online (live classes)"}</option>
              <option value="OFFLINE">{isCorporate ? "On-site at our office / venue (any city)" : "Offline / in person (Bhopal)"}</option>
              <option value="EITHER">Either / not sure</option>
            </select>
          </Field>
        )}

        {!isContact && !isCorporate && (
          <Field label="Preferred time" name={id("preferredTime")} error={errors.preferredTime}>
            <select id={id("preferredTime")} className="field" value={values.preferredTime} onChange={(e) => set("preferredTime", e.target.value)}>
              <option value="">Select</option>
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        )}

        {isCorporate && (
          <fieldset className={compact ? "" : "sm:col-span-2"}>
            <legend className="field-label">Training requirements</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              {CORPORATE_PROGRAMS.map((p) => (
                <label key={p} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-cream px-3 py-2.5 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-royal"
                    checked={values.requirements.includes(p)}
                    onChange={(e) => set("requirements", e.target.checked ? [...values.requirements, p] : values.requirements.filter((r) => r !== p))}
                  />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Field
          label={isCorporate ? "Additional information" : isExecutive ? "What would you like to achieve?" : isContact ? "Your message" : "Message (optional)"}
          name={id("message")}
          error={errors.message}
          required={isContact}
          className={compact ? "" : "sm:col-span-2"}
        >
          <textarea id={id("message")} className="field" rows={compact ? 3 : 4} value={values.message} onChange={(e) => set("message", e.target.value)} aria-invalid={Boolean(errors.message) || undefined} maxLength={3000} />
        </Field>
      </div>

      <div className="mt-5 space-y-3 text-sm">
        {isSchool && (
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={values.guardianConsent} onChange={(e) => set("guardianConsent", e.target.checked)} aria-invalid={Boolean(errors.guardianConsent) || undefined} />
            <span className="text-muted">
              I am the parent/legal guardian of the student and I consent to {settings.businessName} processing these details to respond to this enquiry. <span className="text-red-600">*</span>
            </span>
          </label>
        )}
        {errors.guardianConsent && <p className="field-error">{errors.guardianConsent}</p>}
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={values.consent} onChange={(e) => set("consent", e.target.checked)} aria-invalid={Boolean(errors.consent) || undefined} />
          <span className="text-muted">
            I agree to be contacted by phone, WhatsApp or email about this enquiry, and I have read the{" "}
            <Link href="/privacy-policy" className="font-semibold text-royal underline" target="_blank">
              Privacy Policy
            </Link>
            . <span className="text-red-600">*</span>
          </span>
        </label>
        {errors.consent && <p className="field-error">{errors.consent}</p>}
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-royal" checked={values.marketingConsent} onChange={(e) => set("marketingConsent", e.target.checked)} />
          <span className="text-muted">Send me occasional updates about new programs and workshops (optional).</span>
        </label>
      </div>

      {status === "error" && serverMessage && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {serverMessage}
        </p>
      )}

      <button type="submit" className="btn btn-primary mt-5 w-full sm:w-auto" disabled={status === "submitting"}>
        {status === "submitting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {status === "submitting" ? "Sending…" : (submitLabel ?? "Send Enquiry")}
      </button>
    </form>
  );
}
