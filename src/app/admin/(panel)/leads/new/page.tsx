import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { LEAD_SOURCES } from "@/lib/leads";
import { Card, PageHeader } from "@/components/admin/ui";
import { LeadForm } from "../LeadForms";

export const metadata: Metadata = { title: "Add lead" };

const MANUAL = ["MANUAL", "PHONE", "WHATSAPP", "OTHER"];

export default async function NewLeadPage() {
  await requireAdminPage("leads:edit");
  const courses = await db.course.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } });
  return (
    <>
      <PageHeader back={{ href: "/admin/leads", label: "All leads" }} title="Add a lead" description="Record an enquiry received by phone, WhatsApp, in person or elsewhere." />
      <Card className="max-w-3xl">
        <LeadForm
          courses={courses.map((c) => ({ value: c.id, label: c.title }))}
          sources={LEAD_SOURCES.filter((s) => MANUAL.includes(s.value)).map((s) => ({ value: s.value, label: s.label }))}
        />
      </Card>
    </>
  );
}
