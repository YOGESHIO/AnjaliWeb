import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { leadWhere, pickLeadFilters } from "@/lib/lead-query";
import { sourceLabel, statusLabel } from "@/lib/leads";
import { countryName } from "@/lib/countries";
import { audit } from "@/lib/audit";
import { csvResponse, toCsv } from "@/lib/csv";
import { formatDateTime, toZonedInput } from "@/lib/dates";
import { formatLeadNumber } from "@/lib/utils";

const MAX_ROWS = 20_000;

export async function GET(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin || !can(admin.role, "leads:export")) return NextResponse.json({ ok: false }, { status: 403 });

  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const filters = pickLeadFilters(sp);
  const s = await getSettings();
  const tz = s.booking.timezone;
  const leads = await db.lead.findMany({
    where: leadWhere(filters, tz),
    orderBy: { createdAt: "desc" },
    take: MAX_ROWS,
    include: { notes: { orderBy: { createdAt: "asc" }, select: { body: true } } },
  });

  const header = [
    "Lead ID", "Full name", "Phone", "Email", "Country", "Program", "Mode", "Preferred time", "Message",
    "Source", "Landing page", "Referrer", "UTM source", "UTM medium", "UTM campaign", "UTM term", "UTM content",
    "Enquiry date", "Last enquiry", "Submissions", "Consent", "Consent date", "Marketing consent", "Status", "Next follow-up",
    "Company", "Designation", "Employees", "Student name", "Student class", "Parent/guardian", "Internal notes",
  ];
  const rows = leads.map((l) => [
    formatLeadNumber(l.leadNumber), l.fullName, l.phone, l.email, l.country ? countryName(l.country) : "", l.programInterest, l.mode,
    l.preferredTime, l.message, sourceLabel(l.source), l.landingPage, l.referrer, l.utmSource, l.utmMedium, l.utmCampaign, l.utmTerm,
    l.utmContent, formatDateTime(l.createdAt, tz), formatDateTime(l.lastSubmittedAt, tz), l.submissionCount, l.consentGiven ? "Yes" : "No",
    l.consentAt ? formatDateTime(l.consentAt, tz) : "", l.marketingConsent ? "Yes" : "No", statusLabel(l.status),
    l.nextFollowUpAt ? formatDateTime(l.nextFollowUpAt, tz) : "", l.companyName, l.designation, l.employeeCount, l.studentName,
    l.studentClass, l.guardianName, l.notes.map((n) => n.body).join(" | "),
  ]);

  await audit(admin.id, "EXPORT", "lead", null, { count: leads.length, filters });
  return csvResponse(toCsv(header, rows), `leads-${toZonedInput(new Date(), tz, false)}.csv`);
}
