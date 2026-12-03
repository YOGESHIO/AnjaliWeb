import "server-only";
import { db } from "@/lib/db";
import type { Lead, LeadSource, LeadStatus, Prisma, TrainingMode } from "@/generated/prisma/client";

export const LEAD_STATUSES: { value: LeadStatus; label: string; tone: string }[] = [
  { value: "NEW", label: "New Lead", tone: "blue" },
  { value: "CONTACTED", label: "Contacted", tone: "indigo" },
  { value: "DEMO_SCHEDULED", label: "Demo Scheduled", tone: "violet" },
  { value: "DEMO_COMPLETED", label: "Demo Completed", tone: "purple" },
  { value: "INTERESTED", label: "Interested", tone: "amber" },
  { value: "FOLLOW_UP", label: "Follow-up Required", tone: "orange" },
  { value: "CONVERTED", label: "Converted", tone: "green" },
  { value: "NOT_INTERESTED", label: "Not Interested", tone: "gray" },
  { value: "CLOSED", label: "Closed", tone: "slate" },
];
export const statusLabel = (s: string) => LEAD_STATUSES.find((x) => x.value === s)?.label ?? s;

export const LEAD_SOURCES: { value: LeadSource; label: string }[] = [
  { value: "HOME_FORM", label: "Homepage form" },
  { value: "COURSE_FORM", label: "Program page form" },
  { value: "CONTACT_FORM", label: "Contact page" },
  { value: "CORPORATE_FORM", label: "Corporate form" },
  { value: "EXECUTIVE_FORM", label: "Executive form" },
  { value: "DEMO_BOOKING", label: "Demo booking" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "PHONE", label: "Phone call" },
  { value: "MANUAL", label: "Manual entry" },
  { value: "OTHER", label: "Other" },
];
export const sourceLabel = (s: string) => LEAD_SOURCES.find((x) => x.value === s)?.label ?? s;

/** Statuses after which a repeat enquiry should re-open the lead for follow-up. */
const REOPEN_FROM: LeadStatus[] = ["NOT_INTERESTED", "CLOSED"];
/** Repeat submissions from the same phone/email within this window merge into one lead. */
export const DUPLICATE_WINDOW_DAYS = 30;
/** Identical repeat submissions inside this window are ignored entirely (double clicks, refreshes). */
const IGNORE_WINDOW_MS = 2 * 60_000;

export type NewLeadData = {
  fullName: string;
  phone?: string | null;
  email?: string | null;
  country?: string | null;
  courseId?: string | null;
  programInterest?: string | null;
  mode?: TrainingMode | null;
  preferredTime?: string | null;
  message?: string | null;
  source: LeadSource;
  landingPage?: string | null;
  referrer?: string | null;
  visitorId?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  consentGiven: boolean;
  consentVersion?: string | null;
  marketingConsent?: boolean;
  companyName?: string | null;
  designation?: string | null;
  employeeCount?: string | null;
  isMinor?: boolean;
  guardianName?: string | null;
  studentName?: string | null;
  studentClass?: string | null;
  extra?: Prisma.InputJsonValue;
  status?: LeadStatus;
};

const empty = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

/**
 * Creates a lead, or merges a repeat submission into the existing lead for the same
 * phone number or email (within DUPLICATE_WINDOW_DAYS). Every submission is recorded
 * in the lead's activity history.
 */
export async function createOrMergeLead(
  data: NewLeadData,
  adminId?: string | null,
): Promise<{ lead: Lead; duplicate: boolean; ignored: boolean }> {
  const phone = empty(data.phone);
  const email = empty(data.email)?.toLowerCase() ?? null;
  const since = new Date(Date.now() - DUPLICATE_WINDOW_DAYS * 86400_000);

  const identity: Prisma.LeadWhereInput[] = [];
  if (phone) identity.push({ phone });
  if (email) identity.push({ email });

  const existing =
    identity.length && data.source !== "MANUAL"
      ? await db.lead.findFirst({
          where: { deletedAt: null, lastSubmittedAt: { gte: since }, OR: identity },
          orderBy: { lastSubmittedAt: "desc" },
        })
      : null;

  if (existing) {
    const sameMessage = (existing.message ?? "") === (data.message ?? "") && existing.programInterest === (data.programInterest ?? null);
    if (sameMessage && Date.now() - existing.lastSubmittedAt.getTime() < IGNORE_WINDOW_MS) {
      return { lead: existing, duplicate: true, ignored: true };
    }
    const updated = await db.lead.update({
      where: { id: existing.id },
      data: {
        submissionCount: { increment: 1 },
        lastSubmittedAt: new Date(),
        // Fill gaps without overwriting what the team may have corrected
        email: existing.email ?? email,
        phone: existing.phone ?? phone,
        country: existing.country ?? data.country ?? null,
        visitorId: existing.visitorId ?? data.visitorId ?? null,
        courseId: data.courseId ?? existing.courseId,
        programInterest: data.programInterest ?? existing.programInterest,
        companyName: existing.companyName ?? empty(data.companyName),
        designation: existing.designation ?? empty(data.designation),
        consentGiven: existing.consentGiven || data.consentGiven,
        consentAt: data.consentGiven ? new Date() : existing.consentAt,
        consentVersion: data.consentVersion ?? existing.consentVersion,
        marketingConsent: existing.marketingConsent || Boolean(data.marketingConsent),
        status: REOPEN_FROM.includes(existing.status) ? "FOLLOW_UP" : existing.status,
        activities: {
          create: {
            type: "DUPLICATE_SUBMISSION",
            description: `Repeat enquiry via ${data.source.replace(/_/g, " ").toLowerCase()}${data.programInterest ? ` – ${data.programInterest}` : ""}`,
            meta: {
              message: data.message ?? null,
              preferredTime: data.preferredTime ?? null,
              mode: data.mode ?? null,
              landingPage: data.landingPage ?? null,
              utmSource: data.utmSource ?? null,
              utmCampaign: data.utmCampaign ?? null,
            },
          },
        },
      },
    });
    return { lead: updated, duplicate: true, ignored: false };
  }

  const lead = await db.lead.create({
    data: {
      fullName: data.fullName.trim(),
      phone,
      email,
      country: data.country || null,
      courseId: data.courseId || null,
      programInterest: empty(data.programInterest),
      mode: data.mode ?? null,
      preferredTime: empty(data.preferredTime),
      message: empty(data.message),
      source: data.source,
      landingPage: empty(data.landingPage),
      referrer: empty(data.referrer),
      visitorId: data.visitorId ?? null,
      utmSource: empty(data.utmSource),
      utmMedium: empty(data.utmMedium),
      utmCampaign: empty(data.utmCampaign),
      utmTerm: empty(data.utmTerm),
      utmContent: empty(data.utmContent),
      consentGiven: data.consentGiven,
      consentAt: data.consentGiven ? new Date() : null,
      consentVersion: data.consentVersion ?? null,
      marketingConsent: Boolean(data.marketingConsent),
      companyName: empty(data.companyName),
      designation: empty(data.designation),
      employeeCount: empty(data.employeeCount),
      isMinor: Boolean(data.isMinor),
      guardianName: empty(data.guardianName),
      studentName: empty(data.studentName),
      studentClass: empty(data.studentClass),
      extra: data.extra,
      status: data.status ?? "NEW",
      activities: {
        create: {
          type: "CREATED",
          adminId: adminId ?? null,
          description: data.source === "MANUAL" ? "Lead added manually" : `Enquiry received via ${data.source.replace(/_/g, " ").toLowerCase()}`,
        },
      },
    },
  });
  return { lead, duplicate: false, ignored: false };
}
