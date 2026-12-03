"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ATextarea } from "@/components/admin/Fields";
import {
  cancelBookingAction,
  completeBookingAction,
  confirmBookingAction,
  rescheduleBookingAction,
  saveBookingNotesAction,
} from "../../../_actions/bookings";

const Notify = ({ label = "Email the visitor about this change" }: { label?: string }) => <ACheckbox name="notify" label={label} defaultChecked />;

export function ConfirmForm({ id, meetingLink, mode }: { id: string; meetingLink: string; mode: string }) {
  return (
    <ActionForm action={confirmBookingAction} submitLabel="Confirm booking" className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {mode !== "OFFLINE" && <AField name="meetingLink" label="Meeting link (Zoom / Google Meet / Teams)" type="url" defaultValue={meetingLink} />}
      {mode === "OFFLINE" && <input type="hidden" name="meetingLink" value={meetingLink} />}
      <Notify label="Send confirmation email with calendar invite" />
    </ActionForm>
  );
}

export function RescheduleForm({ id, current, tz }: { id: string; current: string; tz: string }) {
  return (
    <ActionForm action={rescheduleBookingAction} submitLabel="Reschedule" submitClassName="admin-btn-secondary" className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <AField name="startsAt" label={`New date & time (${tz})`} type="datetime-local" defaultValue={current} required />
      <Notify />
    </ActionForm>
  );
}

export function CompleteForm({ id }: { id: string }) {
  return (
    <ActionForm action={completeBookingAction} submitLabel="Mark as completed" submitClassName="admin-btn-secondary" className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Notify label="Send a thank-you email" />
    </ActionForm>
  );
}

export function CancelForm({ id }: { id: string }) {
  return (
    <ActionForm action={cancelBookingAction} submitLabel="Cancel / reject booking" submitClassName="admin-btn-danger" confirm="Cancel this demo booking?" className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <AField name="reason" label="Reason (shared internally)" placeholder="e.g. Visitor asked to cancel" />
      <Notify />
    </ActionForm>
  );
}

export function NotesForm({ id, notes, meetingLink }: { id: string; notes: string; meetingLink: string }) {
  return (
    <ActionForm action={saveBookingNotesAction} className="space-y-3" inlineStatus>
      <input type="hidden" name="id" value={id} />
      <AField name="meetingLink" label="Meeting link" type="url" defaultValue={meetingLink} />
      <ATextarea name="adminNotes" label="Admin notes" defaultValue={notes} rows={4} />
    </ActionForm>
  );
}
