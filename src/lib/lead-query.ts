import "server-only";
import type { LeadSource, LeadStatus, Prisma } from "@/generated/prisma/client";
import { LEAD_SOURCES, LEAD_STATUSES } from "@/lib/leads";
import { parseZonedInput } from "@/lib/dates";

export type LeadFilters = {
  q?: string;
  status?: string;
  course?: string;
  country?: string;
  source?: string;
  from?: string;
  to?: string;
  followUp?: string;
  trash?: string;
};

export const LEAD_FILTER_KEYS = ["q", "status", "course", "country", "source", "from", "to", "followUp", "trash"] as const;

export function pickLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const out: LeadFilters = {};
  for (const k of LEAD_FILTER_KEYS) {
    const v = sp[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    if (s) out[k] = s.slice(0, 120);
  }
  return out;
}

/** Converts list filters into a Prisma where clause. Dates are interpreted in the business time zone. */
export function leadWhere(f: LeadFilters, tz: string): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = { deletedAt: f.trash === "1" ? { not: null } : null };
  if (f.status && LEAD_STATUSES.some((s) => s.value === f.status)) where.status = f.status as LeadStatus;
  if (f.source && LEAD_SOURCES.some((s) => s.value === f.source)) where.source = f.source as LeadSource;
  if (f.course) where.courseId = f.course === "none" ? null : f.course;
  if (f.country && /^[A-Z]{2}$/.test(f.country)) where.country = f.country;

  const from = f.from ? parseZonedInput(f.from, tz) : null;
  const toStart = f.to ? parseZonedInput(f.to, tz) : null;
  if (from || toStart) {
    where.createdAt = {
      ...(from ? { gte: from } : {}),
      ...(toStart ? { lt: new Date(toStart.getTime() + 86400_000) } : {}),
    };
  }

  if (f.followUp === "due") {
    where.nextFollowUpAt = { lte: new Date() };
    where.status = { notIn: ["CONVERTED", "NOT_INTERESTED", "CLOSED"] };
  }

  if (f.q) {
    const q = f.q;
    const digits = q.replace(/\D/g, "");
    const num = /^(?:AEA-?)?0*(\d{1,9})$/i.exec(q);
    const or: Prisma.LeadWhereInput[] = [
      { fullName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { programInterest: { contains: q, mode: "insensitive" } },
      { studentName: { contains: q, mode: "insensitive" } },
    ];
    if (digits.length >= 4) or.push({ phone: { contains: digits } });
    if (num) or.push({ leadNumber: Number(num[1]) });
    where.OR = or;
  }
  return where;
}
