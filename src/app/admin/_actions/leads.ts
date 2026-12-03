"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { LeadSource, LeadStatus, TrainingMode } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { createOrMergeLead, LEAD_STATUSES, statusLabel } from "@/lib/leads";
import { getSettings } from "@/lib/settings";
import { parseZonedInput } from "@/lib/dates";
import { normalizePhone } from "@/lib/validation";
import { isCountryCode } from "@/lib/countries";
import { FormError, bool, guarded, optStr, str, type ActionState } from "@/lib/admin-form";

const MODES: TrainingMode[] = ["ONLINE", "OFFLINE", "EITHER"];
const MANUAL_SOURCES: LeadSource[] = ["MANUAL", "PHONE", "WHATSAPP", "OTHER"];

function refresh(id?: string) {
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/leads/${id}`);
}

async function readContact(fd: FormData) {
  const fullName = str(fd, "fullName", 120);
  if (fullName.length < 2) throw new FormError("Please enter the lead's name.", { fullName: "Name is required." });
  const country = str(fd, "country", 2).toUpperCase() || null;
  if (country && !isCountryCode(country)) throw new FormError("Select a valid country.", { country: "Invalid country." });
  const phoneRaw = str(fd, "phone", 30);
  const phone = phoneRaw ? normalizePhone(phoneRaw, country) : null;
  if (phoneRaw && !phone) throw new FormError("The phone number is not valid for the selected country.", { phone: "Invalid phone number." });
  const email = str(fd, "email", 160).toLowerCase() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new FormError("Enter a valid email address.", { email: "Invalid email." });
  if (!phone && !email) throw new FormError("Add at least a phone number or an email address.", { phone: "Phone or email is required." });

  const courseId = str(fd, "courseId", 40) || null;
  const course = courseId ? await db.course.findUnique({ where: { id: courseId }, select: { id: true, title: true } }) : null;
  const modeRaw = str(fd, "mode", 10) as TrainingMode;
  return {
    fullName,
    country,
    phone,
    email,
    courseId: course?.id ?? null,
    programInterest: course?.title ?? optStr(fd, "programInterest", 150),
    mode: MODES.includes(modeRaw) ? modeRaw : null,
    preferredTime: optStr(fd, "preferredTime", 120),
    message: optStr(fd, "message", 3000),
    companyName: optStr(fd, "companyName", 160),
    designation: optStr(fd, "designation", 120),
    employeeCount: optStr(fd, "employeeCount", 40),
  };
}

export async function createLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:edit", async (admin) => {
    const c = await readContact(fd);
    const sourceRaw = str(fd, "source", 20) as LeadSource;
    const s = await getSettings();
    const consent = bool(fd, "consentGiven");
    const { lead } = await createOrMergeLead(
      {
        ...c,
        source: MANUAL_SOURCES.includes(sourceRaw) ? sourceRaw : "MANUAL",
        consentGiven: consent,
        consentVersion: consent ? s.privacy.consentVersion : null,
        extra: { addedBy: admin.email },
      },
      admin.id,
    );
    if (sourceRaw !== "MANUAL") {
      // createOrMergeLead treats non-MANUAL sources as public submissions; record who added it.
      await db.leadActivity.create({ data: { leadId: lead.id, adminId: admin.id, type: "UPDATED", description: `Lead recorded by ${admin.name}` } });
    }
    await audit(admin.id, "CREATE", "lead", lead.id);
    refresh();
    redirect(`/admin/leads/${lead.id}?created=1`);
  });
}

export async function updateLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const before = await db.lead.findUniqueOrThrow({ where: { id } });
    const c = await readContact(fd);
    await db.lead.update({
      where: { id },
      data: {
        ...c,
        guardianName: optStr(fd, "guardianName", 120),
        studentName: optStr(fd, "studentName", 120),
        studentClass: optStr(fd, "studentClass", 20),
        activities: { create: { type: "UPDATED", adminId: admin.id, description: "Lead details updated" } },
      },
    });
    const changed = (Object.keys(c) as (keyof typeof c)[]).filter((k) => String(before[k] ?? "") !== String(c[k] ?? ""));
    await audit(admin.id, "UPDATE", "lead", id, { fields: changed });
    refresh(id);
    return { ok: true, message: "Lead details saved." };
  });
}

export async function updateLeadStatusAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const status = str(fd, "status", 30) as LeadStatus;
    if (!LEAD_STATUSES.some((s) => s.value === status)) throw new FormError("Choose a valid status.");
    const s = await getSettings();
    const followRaw = str(fd, "nextFollowUpAt", 20);
    const nextFollowUpAt = followRaw ? parseZonedInput(followRaw, s.booking.timezone) : null;
    if (followRaw && !nextFollowUpAt) throw new FormError("Enter a valid follow-up date.", { nextFollowUpAt: "Invalid date." });
    const note = str(fd, "note", 5000);

    const lead = await db.lead.findUniqueOrThrow({ where: { id } });
    const activities = [];
    if (lead.status !== status) {
      activities.push({ type: "STATUS_CHANGED", adminId: admin.id, description: `Status changed from ${statusLabel(lead.status)} to ${statusLabel(status)}`, meta: { from: lead.status, to: status } });
    }
    if ((lead.nextFollowUpAt?.getTime() ?? null) !== (nextFollowUpAt?.getTime() ?? null)) {
      activities.push({
        type: "UPDATED",
        adminId: admin.id,
        description: nextFollowUpAt ? `Follow-up set for ${followRaw.replace("T", " ")}` : "Follow-up date cleared",
      });
    }
    await db.lead.update({
      where: { id },
      data: {
        status,
        nextFollowUpAt,
        activities: activities.length ? { create: activities } : undefined,
        notes: note ? { create: { body: note, adminId: admin.id } } : undefined,
      },
    });
    if (note) await db.leadActivity.create({ data: { leadId: id, adminId: admin.id, type: "NOTE_ADDED", description: "Internal note added" } });
    await audit(admin.id, "STATUS_UPDATE", "lead", id, { from: lead.status, to: status });
    refresh(id);
    return { ok: true, message: "Lead updated." };
  });
}

export async function addLeadNoteAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:edit", async (admin) => {
    const id = str(fd, "id", 40);
    const body = str(fd, "body", 5000);
    if (!body) throw new FormError("Write a note first.", { body: "Note cannot be empty." });
    await db.lead.update({
      where: { id },
      data: {
        notes: { create: { body, adminId: admin.id } },
        activities: { create: { type: "NOTE_ADDED", adminId: admin.id, description: "Internal note added" } },
      },
    });
    refresh(id);
    return { ok: true, message: "Note added." };
  });
}

export async function deleteLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:delete", async (admin) => {
    const id = str(fd, "id", 40);
    await db.lead.update({ where: { id }, data: { deletedAt: new Date() } });
    await audit(admin.id, "SOFT_DELETE", "lead", id);
    refresh();
    redirect("/admin/leads?deleted=1");
  });
}

export async function restoreLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:delete", async (admin) => {
    const id = str(fd, "id", 40);
    await db.lead.update({
      where: { id },
      data: { deletedAt: null, activities: { create: { type: "UPDATED", adminId: admin.id, description: "Lead restored from trash" } } },
    });
    await audit(admin.id, "RESTORE", "lead", id);
    refresh(id);
    return { ok: true, message: "Lead restored." };
  });
}

/** Permanently erases a lead and its notes/history (data subject erasure requests). */
export async function purgeLeadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:delete", async (admin) => {
    const id = str(fd, "id", 40);
    const lead = await db.lead.findUniqueOrThrow({ where: { id }, select: { leadNumber: true, deletedAt: true } });
    if (!lead.deletedAt) throw new FormError("Move the lead to trash before deleting it permanently.");
    await db.$transaction([
      db.contactMessage.deleteMany({ where: { leadId: id } }),
      db.demoBooking.deleteMany({ where: { leadId: id } }),
      db.lead.delete({ where: { id } }),
    ]);
    await audit(admin.id, "PURGE", "lead", id, { leadNumber: lead.leadNumber });
    refresh();
    redirect("/admin/leads?trash=1&purged=1");
  });
}

export async function markMessageReadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("leads:view", async () => {
    const id = str(fd, "id", 40);
    const unread = bool(fd, "unread");
    await db.contactMessage.update({ where: { id }, data: { readAt: unread ? null : new Date() } });
    refresh();
    return { ok: true, message: unread ? "Marked unread." : "Marked read." };
  });
}

export async function markAllMessagesReadAction(_prev: ActionState): Promise<ActionState> {
  return guarded("leads:view", async () => {
    const { count } = await db.contactMessage.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
    refresh();
    return { ok: true, message: `${count} message${count === 1 ? "" : "s"} marked read.` };
  });
}

