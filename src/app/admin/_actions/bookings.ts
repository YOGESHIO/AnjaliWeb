"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { DemoBooking } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { SlotUnavailableError, rescheduleBooking, setBookingStatus } from "@/lib/bookings";
import { notifyBooking } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { parseZonedInput } from "@/lib/dates";
import { FormError, bool, guarded, str, urlOrPath, type ActionState } from "@/lib/admin-form";

function refresh(id: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/bookings/${id}`);
}

function sendLater(booking: DemoBooking, kind: Parameters<typeof notifyBooking>[1], notify: boolean) {
  if (!notify) return;
  after(() => notifyBooking(booking, kind).catch((e) => console.error("[notify] booking", e)));
}

async function editable(id: string) {
  const b = await db.demoBooking.findUniqueOrThrow({ where: { id } });
  if (b.status === "CANCELLED") throw new FormError("This booking is cancelled.");
  return b;
}

export async function confirmBookingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("bookings:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await editable(id);
    const meetingLink = urlOrPath(fd, "meetingLink", "Meeting link");
    const booking = await setBookingStatus(id, "CONFIRMED", { adminId: admin.id, meetingLink });
    await audit(admin.id, "CONFIRM", "booking", id);
    sendLater(booking, "confirmed", bool(fd, "notify"));
    refresh(id);
    return { ok: true, message: "Booking confirmed." + (bool(fd, "notify") ? " The visitor will receive a confirmation email." : "") };
  });
}

export async function completeBookingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("bookings:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await editable(id);
    const booking = await setBookingStatus(id, "COMPLETED", { adminId: admin.id });
    await audit(admin.id, "COMPLETE", "booking", id);
    sendLater(booking, "completed", bool(fd, "notify"));
    refresh(id);
    return { ok: true, message: "Marked as completed. The lead status has been updated to Demo Completed." };
  });
}

export async function cancelBookingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("bookings:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await editable(id);
    const reason = str(fd, "reason", 300) || null;
    const booking = await setBookingStatus(id, "CANCELLED", { adminId: admin.id, reason });
    await audit(admin.id, "CANCEL", "booking", id, { reason });
    sendLater(booking, "cancelled", bool(fd, "notify"));
    refresh(id);
    return { ok: true, message: "Booking cancelled and the time slot released." };
  });
}

export async function rescheduleBookingAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("bookings:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const s = await getSettings();
    const raw = str(fd, "startsAt", 20);
    const start = parseZonedInput(raw, s.booking.timezone);
    if (!start) throw new FormError("Choose a valid date and time.", { startsAt: "Invalid date/time." });
    try {
      const booking = await rescheduleBooking(id, start, { byAdmin: true, adminId: admin.id });
      await audit(admin.id, "RESCHEDULE", "booking", id, { startsAt: start.toISOString() });
      sendLater(booking, "rescheduled", bool(fd, "notify"));
      refresh(id);
      return { ok: true, message: "Booking rescheduled." };
    } catch (err) {
      if (err instanceof SlotUnavailableError) throw new FormError(err.message, { startsAt: err.message });
      throw err;
    }
  });
}

export async function saveBookingNotesAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("bookings:edit", async (admin) => {
    const id = str(fd, "id", 40);
    await db.demoBooking.update({
      where: { id },
      data: { adminNotes: str(fd, "adminNotes", 5000) || null, meetingLink: urlOrPath(fd, "meetingLink", "Meeting link") },
    });
    await audit(admin.id, "UPDATE", "booking", id);
    refresh(id);
    return { ok: true, message: "Saved." };
  });
}
