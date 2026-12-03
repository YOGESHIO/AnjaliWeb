import "server-only";
import { db } from "@/lib/db";
import { Prisma, type BookingStatus, type DemoBooking, type LeadStatus } from "@/generated/prisma/client";
import { getSettings } from "@/lib/settings";
import { generateSlots, isValidSlot } from "@/lib/slots";
import { createOrMergeLead, type NewLeadData } from "@/lib/leads";
import { randomToken, refCode, sha256 } from "@/lib/crypto";

export const BOOKING_STATUSES: { value: BookingStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "RESCHEDULED", label: "Rescheduled" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];
export const bookingStatusLabel = (s: string) => BOOKING_STATUSES.find((x) => x.value === s)?.label ?? s;

export class SlotUnavailableError extends Error {
  constructor(message = "Sorry, that time slot has just been booked. Please choose another time.") {
    super(message);
  }
}

function isUniqueViolation(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export async function takenSlotKeys(): Promise<Set<string>> {
  const rows = await db.demoBooking.findMany({
    where: { slotKey: { not: null }, startsAt: { gte: new Date(Date.now() - 86400_000) } },
    select: { slotKey: true },
  });
  return new Set(rows.map((r) => r.slotKey!));
}

export async function availableSlots(now = new Date()) {
  const s = await getSettings();
  return generateSlots(s.booking, now, await takenSlotKeys());
}

/** Lead statuses that are "earlier" than a scheduled demo and may be advanced automatically. */
const PRE_DEMO: LeadStatus[] = ["NEW", "CONTACTED", "FOLLOW_UP", "INTERESTED", "NOT_INTERESTED", "CLOSED"];

export type CreateBookingInput = {
  fullName: string;
  phone: string; // E.164
  email: string;
  country: string;
  courseId: string | null;
  programInterest: string | null;
  start: Date;
  timezone: string;
  mode: "ONLINE" | "OFFLINE" | "EITHER";
  message: string | null;
  isMinor: boolean;
  guardianName: string | null;
  consentVersion: string;
  attribution: Pick<NewLeadData, "landingPage" | "referrer" | "visitorId" | "utmSource" | "utmMedium" | "utmCampaign" | "utmTerm" | "utmContent">;
};

export async function createBooking(input: CreateBookingInput, now = new Date()) {
  const s = await getSettings();
  if (!isValidSlot(s.booking, input.start, now)) {
    throw new SlotUnavailableError("That time is no longer available. Please choose another slot.");
  }
  const token = randomToken(24);
  const end = new Date(input.start.getTime() + s.booking.slotMinutes * 60_000);
  const status: BookingStatus = s.booking.autoConfirm ? "CONFIRMED" : "PENDING";

  let booking: DemoBooking;
  try {
    booking = await db.demoBooking.create({
      data: {
        bookingRef: refCode("DEMO"),
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        country: input.country,
        courseId: input.courseId,
        programInterest: input.programInterest,
        startsAt: input.start,
        endsAt: end,
        slotKey: input.start.toISOString(),
        visitorTimezone: input.timezone,
        mode: input.mode === "EITHER" ? "ONLINE" : input.mode,
        message: input.message,
        status,
        confirmedAt: status === "CONFIRMED" ? new Date() : null,
        meetingLink: s.booking.defaultMeetingLink || null,
        manageTokenHash: sha256(token),
      },
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new SlotUnavailableError();
    throw err;
  }

  // Link the booking to a (new or existing) lead in the CRM.
  const { lead } = await createOrMergeLead({
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    country: input.country,
    courseId: input.courseId,
    programInterest: input.programInterest,
    mode: input.mode,
    preferredTime: input.start.toISOString(),
    message: input.message,
    source: "DEMO_BOOKING",
    consentGiven: true,
    consentVersion: input.consentVersion,
    isMinor: input.isMinor,
    guardianName: input.guardianName,
    ...input.attribution,
  });

  await db.$transaction([
    db.demoBooking.update({ where: { id: booking.id }, data: { leadId: lead.id } }),
    db.lead.update({
      where: { id: lead.id },
      data: {
        status: PRE_DEMO.includes(lead.status) ? "DEMO_SCHEDULED" : lead.status,
        activities: {
          create: {
            type: "BOOKING_CREATED",
            description: `Free demo requested (${booking.bookingRef})`,
            meta: { bookingId: booking.id, startsAt: booking.startsAt.toISOString() },
          },
        },
      },
    }),
  ]);

  return { booking: { ...booking, leadId: lead.id }, token, lead };
}

async function logLead(booking: DemoBooking, description: string, adminId?: string | null, status?: LeadStatus) {
  if (!booking.leadId) return;
  const lead = await db.lead.findUnique({ where: { id: booking.leadId }, select: { status: true } });
  if (!lead) return;
  await db.lead.update({
    where: { id: booking.leadId },
    data: {
      status: status && shouldAdvance(lead.status, status) ? status : undefined,
      activities: { create: { type: "BOOKING_UPDATED", adminId: adminId ?? null, description, meta: { bookingId: booking.id } } },
    },
  });
}

function shouldAdvance(current: LeadStatus, next: LeadStatus) {
  if (next === "DEMO_COMPLETED") return ["NEW", "CONTACTED", "DEMO_SCHEDULED", "FOLLOW_UP"].includes(current);
  if (next === "DEMO_SCHEDULED") return PRE_DEMO.includes(current);
  return false;
}

/**
 * Moves a booking to a new start time. Visitors must pick a valid slot; admins may
 * choose any future time (outside normal hours) but still cannot double book.
 */
export async function rescheduleBooking(id: string, start: Date, opts: { byAdmin: boolean; adminId?: string | null }) {
  const s = await getSettings();
  const now = new Date();
  if (start.getTime() < now.getTime()) throw new SlotUnavailableError("Please choose a time in the future.");
  if (!opts.byAdmin && !isValidSlot(s.booking, start, now)) throw new SlotUnavailableError("That time is not available.");

  const current = await db.demoBooking.findUniqueOrThrow({ where: { id } });
  if (current.status === "CANCELLED" || current.status === "COMPLETED") {
    throw new SlotUnavailableError("This booking can no longer be rescheduled.");
  }
  const duration = current.endsAt.getTime() - current.startsAt.getTime();
  try {
    const booking = await db.demoBooking.update({
      where: { id },
      data: {
        startsAt: start,
        endsAt: new Date(start.getTime() + duration),
        slotKey: start.toISOString(),
        status: "RESCHEDULED",
      },
    });
    await logLead(booking, `Demo rescheduled to ${start.toISOString()} ${opts.byAdmin ? "by admin" : "by visitor"}`, opts.adminId, "DEMO_SCHEDULED");
    return booking;
  } catch (err) {
    if (isUniqueViolation(err)) throw new SlotUnavailableError();
    throw err;
  }
}

export async function setBookingStatus(
  id: string,
  status: "CONFIRMED" | "COMPLETED" | "CANCELLED",
  opts: { adminId?: string | null; reason?: string | null; meetingLink?: string | null } = {},
) {
  const data: Prisma.DemoBookingUpdateInput = { status };
  if (status === "CONFIRMED") {
    data.confirmedAt = new Date();
    if (opts.meetingLink !== undefined) data.meetingLink = opts.meetingLink || null;
  }
  if (status === "CANCELLED") {
    data.cancelledAt = new Date();
    data.slotKey = null; // free the slot
    data.cancelReason = opts.reason || null;
  }
  const booking = await db.demoBooking.update({ where: { id }, data });
  const verb = { CONFIRMED: "confirmed", COMPLETED: "marked completed", CANCELLED: "cancelled" }[status];
  await logLead(
    booking,
    `Demo ${booking.bookingRef} ${verb}${opts.reason ? ` – ${opts.reason}` : ""}`,
    opts.adminId,
    status === "COMPLETED" ? "DEMO_COMPLETED" : undefined,
  );
  return booking;
}

export async function findBookingByToken(token: string) {
  if (!token || token.length > 100) return null;
  return db.demoBooking.findUnique({ where: { manageTokenHash: sha256(token) }, include: { course: { select: { title: true } } } });
}
