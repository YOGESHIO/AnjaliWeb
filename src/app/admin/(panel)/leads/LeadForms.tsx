"use client";

import { useMemo } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect, ATextarea } from "@/components/admin/Fields";
import { countryOptions } from "@/lib/countries";
import { addLeadNoteAction, createLeadAction, updateLeadAction, updateLeadStatusAction } from "../../_actions/leads";

type Opt = { value: string; label: string };

export type LeadFormValues = {
  id?: string;
  fullName?: string;
  phone?: string | null;
  email?: string | null;
  country?: string | null;
  courseId?: string | null;
  programInterest?: string | null;
  mode?: string | null;
  preferredTime?: string | null;
  message?: string | null;
  companyName?: string | null;
  designation?: string | null;
  employeeCount?: string | null;
  guardianName?: string | null;
  studentName?: string | null;
  studentClass?: string | null;
  isMinor?: boolean;
};

export function LeadForm({ values = {}, courses, sources }: { values?: LeadFormValues; courses: Opt[]; sources?: Opt[] }) {
  const countries = useMemo(() => countryOptions().map((c) => ({ value: c.code, label: c.name })), []);
  const isNew = !values.id;
  return (
    <ActionForm action={isNew ? createLeadAction : updateLeadAction} submitLabel={isNew ? "Create lead" : "Save details"} className="space-y-4">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <AField name="fullName" label="Full name" required defaultValue={values.fullName} />
        <ASelect name="country" label="Country" options={countries} defaultValue={values.country ?? "IN"} />
        <AField name="phone" label="Phone" type="tel" defaultValue={values.phone} help="Include the country code for international numbers." />
        <AField name="email" label="Email" type="email" defaultValue={values.email} />
        <ASelect name="courseId" label="Program" options={[{ value: "", label: "— Not specified —" }, ...courses]} defaultValue={values.courseId ?? ""} />
        <AField name="programInterest" label="Program interest (if no program selected)" defaultValue={values.programInterest} />
        <ASelect
          name="mode"
          label="Training mode"
          options={[
            { value: "", label: "— Not specified —" },
            { value: "ONLINE", label: "Online" },
            { value: "OFFLINE", label: "Offline / on-site" },
            { value: "EITHER", label: "Either" },
          ]}
          defaultValue={values.mode ?? ""}
        />
        <AField name="preferredTime" label="Preferred time" defaultValue={values.preferredTime} />
        <AField name="companyName" label="Company" defaultValue={values.companyName} />
        <AField name="designation" label="Designation" defaultValue={values.designation} />
        <AField name="employeeCount" label="Number of employees" defaultValue={values.employeeCount} />
        {sources && <ASelect name="source" label="How did this lead reach you?" options={sources} defaultValue="MANUAL" />}
      </div>
      {!isNew && values.isMinor && (
        <div className="grid gap-4 rounded-lg bg-amber-50/60 p-3 sm:grid-cols-3">
          <AField name="studentName" label="Student name" defaultValue={values.studentName} />
          <AField name="studentClass" label="Class" defaultValue={values.studentClass} />
          <AField name="guardianName" label="Parent / guardian" defaultValue={values.guardianName} />
        </div>
      )}
      <ATextarea name="message" label="Message / requirements" defaultValue={values.message} />
      {isNew && (
        <ACheckbox
          name="consentGiven"
          label="This person agreed to be contacted about their enquiry"
          help="Record consent only if the person actually gave it (e.g. on the phone or WhatsApp)."
          defaultChecked
        />
      )}
    </ActionForm>
  );
}

export function LeadStatusForm({ id, status, followUp, statuses }: { id: string; status: string; followUp: string; statuses: Opt[] }) {
  return (
    <ActionForm action={updateLeadStatusAction} submitLabel="Update lead" className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <ASelect name="status" label="Status" options={statuses} defaultValue={status} />
      <AField name="nextFollowUpAt" label="Next follow-up" type="datetime-local" defaultValue={followUp} help="Business time zone. Leave empty for none." />
      <ATextarea name="note" label="Add a note (optional)" rows={3} placeholder="What happened on this call / message?" />
    </ActionForm>
  );
}

export function NoteForm({ id }: { id: string }) {
  return (
    <ActionForm action={addLeadNoteAction} submitLabel="Add note" resetOnSuccess inlineStatus className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <ATextarea name="body" label="Internal note" rows={3} placeholder="Only visible to admins" />
    </ActionForm>
  );
}
