import { z } from "zod";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";
import { isCountryCode } from "@/lib/countries";

/** Validates an international phone number and returns E.164, or null when invalid. */
export function normalizePhone(raw: string, country?: string | null): string | null {
  const value = raw.trim();
  if (!value) return null;
  const parsed = parsePhoneNumberFromString(value, (country || "IN") as CountryCode);
  return parsed && parsed.isValid() ? parsed.number : null;
}

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const MODES = ["ONLINE", "OFFLINE", "EITHER"] as const;
export const FORM_TYPES = ["general", "school", "corporate", "executive", "contact"] as const;

/** Spam / attribution fields sent with every public form. */
const meta = {
  website: z.string().max(0, "Spam detected").optional().default(""), // honeypot
  startedAt: z.coerce.number().optional(),
  landingPage: optionalText(500),
  referrer: optionalText(500),
  utmSource: optionalText(120),
  utmMedium: optionalText(120),
  utmCampaign: optionalText(120),
  utmTerm: optionalText(120),
  utmContent: optionalText(120),
  pagePath: optionalText(300),
};

export const enquirySchema = z
  .object({
    formType: z.enum(FORM_TYPES).default("general"),
    fullName: text(120).min(2, "Please enter your full name."),
    phone: text(30).min(5, "Please enter a valid phone number."),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Please enter a valid email address.").max(160)]).default(""),
    country: z.string().trim().toUpperCase().refine(isCountryCode, "Please select your country."),
    courseSlug: optionalText(100),
    programInterest: optionalText(150),
    mode: z.enum(MODES).optional(),
    preferredTime: optionalText(120),
    message: optionalText(3000),
    subject: optionalText(150),
    // School students (minors)
    studentName: optionalText(120),
    studentClass: optionalText(20),
    guardianName: optionalText(120),
    guardianConsent: z.boolean().optional().default(false),
    // Corporate / executive
    companyName: optionalText(160),
    designation: optionalText(120),
    employeeCount: optionalText(40),
    trainingRequirements: optionalText(3000),
    // Consent
    consent: z.literal(true, { error: "Please agree to be contacted about your enquiry." }),
    marketingConsent: z.boolean().optional().default(false),
    ...meta,
  })
  .superRefine((d, ctx) => {
    if (!normalizePhone(d.phone, d.country)) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Please enter a valid phone number for the selected country." });
    }
    if (d.formType === "school") {
      if (d.guardianName.length < 2) ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Parent/guardian name is required." });
      if (d.studentName.length < 2) ctx.addIssue({ code: "custom", path: ["studentName"], message: "Student name is required." });
      if (!d.guardianConsent)
        ctx.addIssue({ code: "custom", path: ["guardianConsent"], message: "Parent/guardian consent is required for students under 18." });
    }
    if (d.formType === "corporate") {
      if (d.companyName.length < 2) ctx.addIssue({ code: "custom", path: ["companyName"], message: "Company name is required." });
      if (!d.email) ctx.addIssue({ code: "custom", path: ["email"], message: "Business email is required." });
    }
    if (d.formType === "contact" && d.message.length < 5) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "Please enter your message." });
    }
  });
export type EnquiryInput = z.infer<typeof enquirySchema>;

export const bookingSchema = z
  .object({
    fullName: text(120).min(2, "Please enter your full name."),
    phone: text(30).min(5, "Please enter a valid phone number."),
    email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(160),
    country: z.string().trim().toUpperCase().refine(isCountryCode, "Please select your country."),
    courseSlug: optionalText(100),
    slot: z.string().datetime({ message: "Please choose an available time slot." }),
    timezone: text(64).min(1),
    mode: z.enum(MODES).default("ONLINE"),
    message: optionalText(2000),
    isMinor: z.boolean().optional().default(false),
    guardianName: optionalText(120),
    consent: z.literal(true, { error: "Please agree to be contacted about your booking." }),
    ...meta,
  })
  .superRefine((d, ctx) => {
    if (!normalizePhone(d.phone, d.country)) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Please enter a valid phone number for the selected country." });
    }
    if (d.isMinor && d.guardianName.length < 2) {
      ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Parent/guardian name is required for students under 18." });
    }
    try {
      new Intl.DateTimeFormat("en", { timeZone: d.timezone });
    } catch {
      ctx.addIssue({ code: "custom", path: ["timezone"], message: "Invalid time zone." });
    }
  });
export type BookingInput = z.infer<typeof bookingSchema>;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Minimum time a human needs to fill a form; faster submissions are treated as bots. */
export const MIN_FORM_FILL_MS = 2500;
export function looksLikeBot(d: { website?: string; startedAt?: number }) {
  if (d.website) return true;
  if (d.startedAt && Date.now() - d.startedAt < MIN_FORM_FILL_MS) return true;
  return false;
}
