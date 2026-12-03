import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { bookingStatusLabel } from "@/lib/bookings";
import { countryName } from "@/lib/countries";
import { formatDateTime, toZonedInput } from "@/lib/dates";
import { formatInZone } from "@/lib/notify";
import { formatLeadNumber } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { BOOKING_TONES, Badge, Card, DefinitionList, PageHeader } from "@/components/admin/ui";
import { CancelForm, CompleteForm, ConfirmForm, NotesForm, RescheduleForm } from "./BookingForms";

export const metadata: Metadata = { title: "Demo booking" };

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage("bookings:view");
  const { id } = await params;
  const [b, s] = await Promise.all([
    db.demoBooking.findUnique({ where: { id }, include: { lead: { select: { id: true, leadNumber: true, status: true, deletedAt: true } } } }),
    getSettings(),
  ]);
  if (!b) notFound();
  const tz = s.booking.timezone;
  const canEdit = can(admin.role, "bookings:edit");
  const open = b.status !== "CANCELLED" && b.status !== "COMPLETED";
  const isPast = b.startsAt.getTime() < Date.now();
  const wa = whatsappLink(b.phone, `Hello ${b.fullName.split(" ")[0]}, this is ${s.business.founderName} from ${s.business.name} about your free demo class (${b.bookingRef}).`);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/bookings", label: "All bookings" }}
        title={`Demo with ${b.fullName}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {b.bookingRef} <Badge tone={BOOKING_TONES[b.status]}>{bookingStatusLabel(b.status)}</Badge>
          </span>
        }
        actions={
          <>
            <a href={`tel:${b.phone}`} className="admin-btn admin-btn-secondary"><Phone className="h-4 w-4" /> Call</a>
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
            <a href={`mailto:${b.email}`} className="admin-btn admin-btn-secondary"><Mail className="h-4 w-4" /> Email</a>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card title="Booking">
            <DefinitionList
              rows={[
                ["Date & time", <strong key="t">{formatInZone(b.startsAt, tz)}</strong>],
                ["Visitor's local time", b.visitorTimezone !== tz ? `${formatInZone(b.startsAt, b.visitorTimezone)} (${b.visitorTimezone})` : null],
                ["Duration", `${Math.round((b.endsAt.getTime() - b.startsAt.getTime()) / 60000)} minutes`],
                ["Mode", b.mode === "OFFLINE" ? `On-site (${s.business.city})` : "Online"],
                ["Meeting link", b.meetingLink ? <a key="m" href={b.meetingLink} className="text-royal hover:underline" target="_blank" rel="noopener noreferrer">{b.meetingLink}</a> : null],
                ["Program", b.programInterest ?? "General"],
                ["Requested on", formatDateTime(b.createdAt, tz)],
                ["Confirmed on", b.confirmedAt ? formatDateTime(b.confirmedAt, tz) : null],
                ["Cancelled on", b.cancelledAt ? formatDateTime(b.cancelledAt, tz) : null],
                ["Cancellation reason", b.cancelReason],
              ]}
            />
          </Card>
          <Card title="Visitor">
            <DefinitionList
              rows={[
                ["Name", b.fullName],
                ["Phone", b.phone],
                ["Email", b.email],
                ["Country", countryName(b.country)],
                ["Message", b.message],
                [
                  "Lead",
                  b.lead && !b.lead.deletedAt && can(admin.role, "leads:view") ? (
                    <Link key="l" href={`/admin/leads/${b.lead.id}`} className="text-royal hover:underline">{formatLeadNumber(b.lead.leadNumber)}</Link>
                  ) : null,
                ],
              ]}
            />
          </Card>
          {canEdit && (
            <Card title="Notes & meeting link">
              <NotesForm id={b.id} notes={b.adminNotes ?? ""} meetingLink={b.meetingLink ?? ""} />
            </Card>
          )}
        </div>

        {canEdit && open && (
          <div className="space-y-6">
            {(b.status === "PENDING" || b.status === "RESCHEDULED") && (
              <Card title={b.status === "PENDING" ? "Approve request" : "Re-confirm new time"}>
                <ConfirmForm id={b.id} meetingLink={b.meetingLink ?? s.booking.defaultMeetingLink} mode={b.mode} />
              </Card>
            )}
            {isPast && b.status !== "PENDING" && (
              <Card title="After the demo">
                <CompleteForm id={b.id} />
              </Card>
            )}
            <Card title="Reschedule">
              <RescheduleForm id={b.id} current={toZonedInput(b.startsAt, tz)} tz={tz} />
              <p className="mt-2 text-xs text-gray-500">Admins can choose any time, including outside normal hours. Double bookings are prevented.</p>
            </Card>
            <Card title="Cancel">
              <CancelForm id={b.id} />
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
