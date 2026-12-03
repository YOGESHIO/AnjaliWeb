import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Mail, MessageCircle, Phone, Repeat } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { LEAD_STATUSES, sourceLabel, statusLabel } from "@/lib/leads";
import { bookingStatusLabel } from "@/lib/bookings";
import { countryName } from "@/lib/countries";
import { formatDateTime, toZonedInput } from "@/lib/dates";
import { formatLeadNumber } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { BOOKING_TONES, Badge, Card, DefinitionList, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { LeadForm, LeadStatusForm, NoteForm } from "../LeadForms";
import { VisitorJourney } from "./VisitorJourney";
import { deleteLeadAction, purgeLeadAction, restoreLeadAction } from "../../../_actions/leads";

export const metadata: Metadata = { title: "Lead" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function LeadDetailPage({ params, searchParams }: Props) {
  const admin = await requireAdminPage("leads:view");
  const { id } = await params;
  const sp = await searchParams;
  const [lead, courses, s] = await Promise.all([
    db.lead.findUnique({
      where: { id },
      include: {
        course: { select: { title: true, slug: true } },
        notes: { orderBy: { createdAt: "desc" }, include: { admin: { select: { name: true } } } },
        activities: { orderBy: { createdAt: "desc" }, take: 100, include: { admin: { select: { name: true } } } },
        bookings: { orderBy: { startsAt: "desc" } },
        contactMessages: { orderBy: { createdAt: "desc" } },
      },
    }),
    db.course.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, title: true } }),
    getSettings(),
  ]);
  if (!lead) notFound();
  const tz = s.booking.timezone;
  const canEdit = can(admin.role, "leads:edit") && !lead.deletedAt;
  const canDelete = can(admin.role, "leads:delete");
  const tone = LEAD_STATUSES.find((x) => x.value === lead.status)?.tone ?? "gray";
  const first = lead.fullName.split(" ")[0];
  const wa = lead.phone ? whatsappLink(lead.phone, `Hello ${first}, this is ${s.business.founderName} from ${s.business.name}. Thank you for your enquiry${lead.programInterest ? ` about ${lead.programInterest}` : ""}.`) : null;
  const extra = (lead.extra ?? {}) as Record<string, unknown>;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/leads", label: "All leads" }}
        title={lead.fullName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{formatLeadNumber(lead.leadNumber)}</span>
            <Badge tone={tone}>{statusLabel(lead.status)}</Badge>
            {lead.deletedAt && <Badge tone="red">In trash</Badge>}
            {lead.submissionCount > 1 && (
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Repeat className="h-3.5 w-3.5" /> {lead.submissionCount} enquiries
              </span>
            )}
          </span>
        }
        actions={
          <>
            {lead.phone && (
              <a href={`tel:${lead.phone}`} className="admin-btn admin-btn-secondary">
                <Phone className="h-4 w-4" /> Call
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="admin-btn admin-btn-secondary">
                <Mail className="h-4 w-4" /> Email
              </a>
            )}
          </>
        }
      />

      {sp.created && <p className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Lead saved.</p>}
      {lead.deletedAt && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>This lead is in the trash (deleted {formatDateTime(lead.deletedAt, tz)}).</span>
          {canDelete && (
            <div className="flex flex-wrap gap-2">
              <ActionButton action={restoreLeadAction} values={{ id: lead.id }}>Restore</ActionButton>
              <ActionButton
                action={purgeLeadAction}
                values={{ id: lead.id }}
                variant="danger"
                confirm="Permanently erase this lead, its notes, history, messages and demo bookings? This cannot be undone."
              >
                Erase permanently
              </ActionButton>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Enquiry details">
            <DefinitionList
              rows={[
                ["Phone", lead.phone],
                ["Email", lead.email],
                ["Country", lead.country ? countryName(lead.country) : null],
                ["Program", lead.course ? <Link className="text-royal hover:underline" href={`/programs/${lead.course.slug}`} target="_blank">{lead.course.title}</Link> : lead.programInterest],
                ["Training mode", lead.mode === "OFFLINE" ? "Offline / on-site" : lead.mode === "ONLINE" ? "Online" : lead.mode === "EITHER" ? "Either" : null],
                ["Preferred time", lead.preferredTime],
                ["Company", lead.companyName],
                ["Designation", lead.designation],
                ["Employees", lead.employeeCount],
                ["Student", lead.studentName ? `${lead.studentName}${lead.studentClass ? ` (Class ${lead.studentClass})` : ""}` : null],
                ["Parent / guardian", lead.guardianName],
                ["Guardian consent", lead.isMinor ? (extra.guardianConsent ? "Given" : "Not recorded") : null],
                ["Message", lead.message],
              ]}
            />
          </Card>

          <Card title="Source & consent">
            <DefinitionList
              rows={[
                ["Lead source", sourceLabel(lead.source)],
                ["First enquiry", formatDateTime(lead.createdAt, tz)],
                ["Latest enquiry", lead.submissionCount > 1 ? formatDateTime(lead.lastSubmittedAt, tz) : null],
                ["Landing page", lead.landingPage],
                ["Referrer", lead.referrer],
                ["Campaign (UTM)", [lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.utmTerm, lead.utmContent].filter(Boolean).join(" / ") || null],
                ["Contact consent", lead.consentGiven ? `Yes${lead.consentAt ? ` – ${formatDateTime(lead.consentAt, tz)}` : ""}${lead.consentVersion ? ` (policy ${lead.consentVersion})` : ""}` : "No"],
                ["Marketing consent", lead.marketingConsent ? "Yes" : "No"],
              ]}
            />
          </Card>

          <VisitorJourney visitorId={lead.visitorId} tz={tz} />

          {lead.bookings.length > 0 && (
            <Card title="Demo bookings">
              <ul className="divide-y divide-gray-100">
                {lead.bookings.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-2 font-medium hover:text-royal">
                      <CalendarCheck className="h-4 w-4 text-gray-400" /> {formatDateTime(b.startsAt, tz)}
                      <span className="text-xs text-gray-500">{b.bookingRef}</span>
                    </Link>
                    <Badge tone={BOOKING_TONES[b.status]}>{bookingStatusLabel(b.status)}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {lead.contactMessages.length > 0 && (
            <Card title="Contact messages">
              <ul className="space-y-3">
                {lead.contactMessages.map((m) => (
                  <li key={m.id} className="rounded-lg bg-gray-50 p-3 text-sm">
                    <p className="text-xs text-gray-500">
                      {formatDateTime(m.createdAt, tz)}
                      {m.subject ? ` · ${m.subject}` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{m.message}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="History">
            <ol className="relative space-y-4 border-l border-gray-200 pl-5">
              {lead.activities.map((a) => {
                const meta = (a.meta ?? {}) as Record<string, unknown>;
                return (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-gray-300 ring-4 ring-white" />
                    <p className="text-sm text-gray-900">{a.description}</p>
                    {a.type === "DUPLICATE_SUBMISSION" && typeof meta.message === "string" && meta.message && (
                      <p className="mt-1 whitespace-pre-line rounded bg-gray-50 p-2 text-xs text-gray-600">{meta.message}</p>
                    )}
                    <p className="text-xs text-gray-500">
                      {formatDateTime(a.createdAt, tz)}
                      {a.admin ? ` · ${a.admin.name}` : ""}
                    </p>
                  </li>
                );
              })}
            </ol>
          </Card>

          {canEdit && (
            <Card title="Edit lead details">
              <LeadForm
                courses={courses.map((c) => ({ value: c.id, label: c.title }))}
                values={{
                  id: lead.id,
                  fullName: lead.fullName,
                  phone: lead.phone,
                  email: lead.email,
                  country: lead.country,
                  courseId: lead.courseId,
                  programInterest: lead.course ? null : lead.programInterest,
                  mode: lead.mode,
                  preferredTime: lead.preferredTime,
                  message: lead.message,
                  companyName: lead.companyName,
                  designation: lead.designation,
                  employeeCount: lead.employeeCount,
                  guardianName: lead.guardianName,
                  studentName: lead.studentName,
                  studentClass: lead.studentClass,
                  isMinor: lead.isMinor,
                }}
              />
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {canEdit && (
            <Card title="Status & follow-up">
              <LeadStatusForm
                id={lead.id}
                status={lead.status}
                followUp={toZonedInput(lead.nextFollowUpAt, tz)}
                statuses={LEAD_STATUSES.map((x) => ({ value: x.value, label: x.label }))}
              />
            </Card>
          )}

          <Card title={`Internal notes (${lead.notes.length})`}>
            {canEdit && <NoteForm id={lead.id} />}
            <ul className={`space-y-3 ${canEdit ? "mt-5 border-t border-gray-100 pt-4" : ""}`}>
              {lead.notes.length === 0 && <li className="text-sm text-gray-500">No notes yet.</li>}
              {lead.notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-amber-50/60 p-3">
                  <p className="whitespace-pre-line text-sm">{n.body}</p>
                  <p className="mt-1.5 text-xs text-gray-500">
                    {n.admin?.name ?? "Admin"} · {formatDateTime(n.createdAt, tz)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          {canEdit && can(admin.role, "bookings:view") && (
            <Link href={`/book-demo${lead.course ? `?program=${lead.course.slug}` : ""}`} target="_blank" className="admin-btn admin-btn-secondary w-full">
              <CalendarCheck className="h-4 w-4" /> Open demo booking page
            </Link>
          )}

          {canDelete && !lead.deletedAt && (
            <div className="admin-card p-4">
              <p className="text-sm font-semibold text-gray-900">Delete lead</p>
              <p className="mb-3 mt-1 text-xs text-gray-500">Moves the lead to trash. It can be restored or erased permanently from there.</p>
              <ActionButton action={deleteLeadAction} values={{ id: lead.id }} variant="danger" confirm="Move this lead to the trash?">
                Move to trash
              </ActionButton>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
