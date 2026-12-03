import { after } from "next/server";
import { db } from "@/lib/db";
import { json, readJson } from "@/lib/api";
import { enquirySchema, fieldErrors, looksLikeBot, normalizePhone } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, consentedVisitorId, isSameOrigin } from "@/lib/request";
import { createOrMergeLead } from "@/lib/leads";
import { notifyNewLead } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { formatLeadNumber } from "@/lib/utils";
import type { LeadSource } from "@/generated/prisma/client";

const SOURCE_BY_FORM: Record<string, LeadSource> = {
  general: "COURSE_FORM",
  school: "COURSE_FORM",
  corporate: "CORPORATE_FORM",
  executive: "EXECUTIVE_FORM",
  contact: "CONTACT_FORM",
};

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ ok: false, message: "Invalid request origin." }, 403);

  const ip = await clientIp();
  const limit = rateLimit(`lead:${ip}`, 6, 10 * 60_000);
  if (!limit.ok) {
    return json({ ok: false, message: "Too many submissions. Please try again in a few minutes." }, 429, { "Retry-After": String(limit.retryAfter) });
  }

  let body: unknown;
  try {
    body = await readJson(req);
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) }, 422);
  }
  const d = parsed.data;

  // Silently accept bot submissions without storing them (do not reveal detection).
  if (looksLikeBot(d)) return json({ ok: true, reference: "" });

  const settings = await getSettings();
  const course = d.courseSlug ? await db.course.findUnique({ where: { slug: d.courseSlug }, select: { id: true, title: true } }) : null;
  const source: LeadSource = d.pagePath === "/" ? "HOME_FORM" : SOURCE_BY_FORM[d.formType];

  const messageParts = [
    d.subject && `Subject: ${d.subject}`,
    d.trainingRequirements && `Training requirements: ${d.trainingRequirements}`,
    d.message,
  ].filter(Boolean);

  const { lead, duplicate, ignored } = await createOrMergeLead({
    fullName: d.fullName,
    phone: normalizePhone(d.phone, d.country),
    email: d.email || null,
    country: d.country,
    courseId: course?.id ?? null,
    programInterest:
      course?.title ??
      (d.formType === "corporate" ? "Corporate Communication Training" : d.formType === "executive" ? "Leadership & Business Owner Development" : d.programInterest || null),
    mode: d.mode ?? null,
    preferredTime: d.preferredTime || null,
    message: messageParts.join("\n\n") || null,
    source,
    landingPage: d.landingPage || d.pagePath || null,
    referrer: d.referrer || null,
    visitorId: await consentedVisitorId(),
    utmSource: d.utmSource,
    utmMedium: d.utmMedium,
    utmCampaign: d.utmCampaign,
    utmTerm: d.utmTerm,
    utmContent: d.utmContent,
    consentGiven: true,
    consentVersion: settings.privacy.consentVersion,
    marketingConsent: d.marketingConsent,
    companyName: d.companyName,
    designation: d.designation,
    employeeCount: d.employeeCount,
    isMinor: d.formType === "school",
    guardianName: d.formType === "school" ? d.guardianName : null,
    studentName: d.studentName,
    studentClass: d.studentClass,
    extra: d.formType === "school" ? { guardianConsent: d.guardianConsent, formType: d.formType } : { formType: d.formType },
  });

  if (!ignored) {
    if (d.formType === "contact") {
      await db.contactMessage.create({
        data: { leadId: lead.id, name: d.fullName, email: d.email || null, phone: lead.phone, subject: d.subject || null, message: d.message },
      });
    }
    // Send notifications after the response so the visitor is not kept waiting.
    after(() => notifyNewLead(lead, { duplicate }).catch((e) => console.error("[notify] lead", e)));
  }

  return json({ ok: true, reference: formatLeadNumber(lead.leadNumber) });
}
