import "server-only";
import type { DemoBooking, Lead } from "@/generated/prisma/client";
import { getSettings, type Settings } from "@/lib/settings";
import { emailLayout, escapeHtml, rowsHtml, sendMail } from "@/lib/email";
import { buildIcs } from "@/lib/ics";
import { countryName } from "@/lib/countries";
import { formatLeadNumber, siteUrl } from "@/lib/utils";

const SOURCE_LABELS: Record<string, string> = {
  HOME_FORM: "Homepage form",
  COURSE_FORM: "Program page form",
  CONTACT_FORM: "Contact page",
  CORPORATE_FORM: "Corporate training form",
  EXECUTIVE_FORM: "Executive coaching form",
  DEMO_BOOKING: "Free demo booking",
  WHATSAPP: "WhatsApp",
  PHONE: "Phone",
  MANUAL: "Added manually",
  OTHER: "Other",
};

function adminEmail(s: Settings) {
  return s.contact.adminNotificationEmail || process.env.ADMIN_NOTIFICATION_EMAIL || s.contact.email || "";
}

export function formatInZone(date: Date, tz: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(date);
}

/** Optional WhatsApp Business Cloud API alert using an approved template with one body parameter. */
async function sendWhatsAppAlert(text: string) {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = process.env.WHATSAPP_ALERT_TO;
  if (!token || !phoneId || !to) return;
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME || "new_lead_alert",
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [{ type: "body", parameters: [{ type: "text", text: text.slice(0, 900) }] }],
        },
      }),
    });
    if (!res.ok) console.error("[whatsapp] alert failed", res.status, await res.text());
  } catch (err) {
    console.error("[whatsapp] alert error", err);
  }
}

export async function notifyNewLead(lead: Lead, opts: { duplicate?: boolean } = {}) {
  const s = await getSettings();
  const to = adminEmail(s);
  const ref = formatLeadNumber(lead.leadNumber);
  const rows: [string, string | null | undefined][] = [
    ["Lead ID", ref],
    ["Name", lead.fullName],
    ["Phone", lead.phone],
    ["Email", lead.email],
    ["Country", lead.country ? countryName(lead.country) : null],
    ["Program", lead.programInterest],
    ["Mode", lead.mode],
    ["Preferred time", lead.preferredTime],
    ["Company", lead.companyName],
    ["Designation", lead.designation],
    ["Employees", lead.employeeCount],
    ["Student", lead.studentName ? `${lead.studentName}${lead.studentClass ? ` (Class ${lead.studentClass})` : ""}` : null],
    ["Parent/guardian", lead.guardianName],
    ["Message", lead.message],
    ["Source", SOURCE_LABELS[lead.source] ?? lead.source],
    ["Landing page", lead.landingPage],
    ["Campaign", [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" / ") || null],
  ];

  if (s.notifications.emailAdminOnLead && to) {
    const title = opts.duplicate ? `Repeat enquiry from ${lead.fullName}` : `New enquiry: ${lead.fullName}`;
    const link = siteUrl(`/admin/leads/${lead.id}`);
    await sendMail({
      to,
      subject: `${title} (${ref})`,
      replyTo: lead.email || undefined,
      html: emailLayout(
        title,
        `${rowsHtml(rows)}<p style="margin-top:20px"><a href="${escapeHtml(link)}" style="background:#2563EB;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open in dashboard</a></p>`,
        s.business.name,
      ),
      text: `${title}\n\n${rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${link}`,
    });
  }

  if (s.notifications.whatsappAdminAlert && !opts.duplicate) {
    await sendWhatsAppAlert(`${ref} ${lead.fullName} – ${lead.programInterest || "General enquiry"} – ${lead.phone || lead.email || ""}`);
  }

  // Acknowledge the visitor (they consented to be contacted about their enquiry).
  if (s.notifications.emailVisitorAck && lead.email && lead.consentGiven && !opts.duplicate) {
    const first = lead.fullName.split(" ")[0];
    await sendMail({
      to: lead.email,
      subject: `Thank you for contacting ${s.business.name}`,
      html: emailLayout(
        `Thank you, ${first}!`,
        `<p>We have received your enquiry${lead.programInterest ? ` about <strong>${escapeHtml(lead.programInterest)}</strong>` : ""}. ${escapeHtml(s.business.founderName)} or a member of the team will get in touch with you shortly.</p>
         <p>Your reference number is <strong>${ref}</strong>.</p>
         <p>Want to get started sooner? <a href="${escapeHtml(siteUrl("/book-demo"))}">Book your free demo class</a>.</p>`,
        s.business.name,
      ),
      text: `Thank you, ${first}! We have received your enquiry. Reference: ${ref}. Book a free demo: ${siteUrl("/book-demo")}`,
    });
  }
}

export async function notifyBooking(
  booking: DemoBooking,
  kind: "created" | "confirmed" | "rescheduled" | "cancelled" | "completed",
  manageToken?: string,
) {
  const s = await getSettings();
  const bizTz = s.booking.timezone;
  const whenVisitor = formatInZone(booking.startsAt, booking.visitorTimezone);
  const whenBiz = formatInZone(booking.startsAt, bizTz);
  const manageUrl = manageToken ? siteUrl(`/booking/${manageToken}`) : null;
  const meeting = booking.meetingLink || null;

  const ics = buildIcs(
    [
      {
        uid: `${booking.id}@anjali-english-academy`,
        start: booking.startsAt,
        end: booking.endsAt,
        summary: `Free Demo Class – ${s.business.name}`,
        description: `${booking.programInterest || "Demo class"}${meeting ? `\nJoin: ${meeting}` : ""}`,
        location: booking.mode === "OFFLINE" ? `${s.business.city}` : meeting || "Online",
        status: kind === "cancelled" ? "CANCELLED" : booking.status === "CONFIRMED" ? "CONFIRMED" : "TENTATIVE",
      },
    ],
    "Demo Class",
    "PUBLISH",
  );

  const visitorCopy: Record<typeof kind, { subject: string; title: string; body: string }> = {
    created: {
      subject: `Demo class request received – ${booking.bookingRef}`,
      title: "Your free demo class request is received",
      body: `We have received your request for <strong>${escapeHtml(whenVisitor)}</strong>. We will confirm your slot shortly.`,
    },
    confirmed: {
      subject: `Demo class confirmed – ${booking.bookingRef}`,
      title: "Your free demo class is confirmed",
      body: `Your demo class is confirmed for <strong>${escapeHtml(whenVisitor)}</strong>.`,
    },
    rescheduled: {
      subject: `Demo class rescheduled – ${booking.bookingRef}`,
      title: "Your demo class has a new time",
      body: `Your demo class is now scheduled for <strong>${escapeHtml(whenVisitor)}</strong>.`,
    },
    cancelled: {
      subject: `Demo class cancelled – ${booking.bookingRef}`,
      title: "Your demo class has been cancelled",
      body: `Your demo class scheduled for ${escapeHtml(whenVisitor)} has been cancelled. You are welcome to book another time.`,
    },
    completed: {
      subject: `Thank you for attending – ${s.business.name}`,
      title: "Thank you for attending your demo class",
      body: `We hope you enjoyed the session. Reply to this email if you have any questions about your personalised training plan.`,
    },
  };

  const c = visitorCopy[kind];
  const details = rowsHtml([
    ["Booking reference", booking.bookingRef],
    ["Program", booking.programInterest],
    ["Time (your time zone)", whenVisitor],
    ["Mode", booking.mode === "OFFLINE" ? `On-site (${s.business.city})` : "Online"],
    ["Meeting link", meeting],
  ]);
  await sendMail({
    to: booking.email,
    subject: c.subject,
    html: emailLayout(
      c.title,
      `<p>Hello ${escapeHtml(booking.fullName.split(" ")[0])},</p><p>${c.body}</p>${details}${
        manageUrl && kind !== "completed" && kind !== "cancelled"
          ? `<p style="margin-top:20px"><a href="${escapeHtml(manageUrl)}">View, reschedule or cancel your booking</a></p>`
          : ""
      }`,
      s.business.name,
    ),
    text: `${c.title}\nReference: ${booking.bookingRef}\nTime: ${whenVisitor}${manageUrl ? `\nManage: ${manageUrl}` : ""}`,
    attachments: kind === "completed" ? undefined : [{ filename: "demo-class.ics", content: ics, contentType: "text/calendar" }],
  });

  const to = adminEmail(s);
  if (to && kind !== "completed") {
    const title = `Demo booking ${kind}: ${booking.fullName}`;
    await sendMail({
      to,
      subject: `${title} – ${whenBiz}`,
      replyTo: booking.email,
      html: emailLayout(
        title,
        `${rowsHtml([
          ["Reference", booking.bookingRef],
          ["Name", booking.fullName],
          ["Phone", booking.phone],
          ["Email", booking.email],
          ["Country", countryName(booking.country)],
          ["Program", booking.programInterest],
          ["Time (business)", whenBiz],
          ["Time (visitor)", `${whenVisitor} (${booking.visitorTimezone})`],
          ["Mode", booking.mode],
          ["Message", booking.message],
        ])}<p style="margin-top:20px"><a href="${escapeHtml(siteUrl(`/admin/bookings/${booking.id}`))}">Open booking in dashboard</a></p>`,
        s.business.name,
      ),
      text: `${title}\n${booking.bookingRef}\n${whenBiz}\n${siteUrl(`/admin/bookings/${booking.id}`)}`,
    });
  }
  if (kind === "created" && s.notifications.whatsappAdminAlert) {
    await sendWhatsAppAlert(`Demo request ${booking.bookingRef}: ${booking.fullName} – ${whenBiz}`);
  }
}
