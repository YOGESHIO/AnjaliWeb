import { after } from "next/server";
import { db } from "@/lib/db";
import { json, readJson } from "@/lib/api";
import { bookingSchema, fieldErrors, looksLikeBot, normalizePhone } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, consentedVisitorId, isSameOrigin } from "@/lib/request";
import { SlotUnavailableError, createBooking } from "@/lib/bookings";
import { notifyBooking, notifyNewLead } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ ok: false, message: "Invalid request origin." }, 403);
  const ip = await clientIp();
  const limit = rateLimit(`booking:${ip}`, 5, 30 * 60_000);
  if (!limit.ok) return json({ ok: false, message: "Too many booking attempts. Please try again later." }, 429, { "Retry-After": String(limit.retryAfter) });

  let body: unknown;
  try {
    body = await readJson(req);
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) }, 422);
  const d = parsed.data;
  if (looksLikeBot(d)) return json({ ok: false, message: "Please try again." }, 400);

  const settings = await getSettings();
  const course = d.courseSlug ? await db.course.findUnique({ where: { slug: d.courseSlug }, select: { id: true, title: true } }) : null;

  try {
    const { booking, token, lead } = await createBooking({
      fullName: d.fullName,
      phone: normalizePhone(d.phone, d.country)!,
      email: d.email,
      country: d.country,
      courseId: course?.id ?? null,
      programInterest: course?.title ?? null,
      start: new Date(d.slot),
      timezone: d.timezone,
      mode: d.mode,
      message: d.message || null,
      isMinor: d.isMinor,
      guardianName: d.isMinor ? d.guardianName : null,
      consentVersion: settings.privacy.consentVersion,
      attribution: {
        landingPage: d.landingPage || d.pagePath,
        referrer: d.referrer,
        visitorId: await consentedVisitorId(),
        utmSource: d.utmSource,
        utmMedium: d.utmMedium,
        utmCampaign: d.utmCampaign,
        utmTerm: d.utmTerm,
        utmContent: d.utmContent,
      },
    });
    after(async () => {
      await notifyBooking(booking, booking.status === "CONFIRMED" ? "confirmed" : "created", token).catch((e) => console.error("[notify] booking", e));
      if (lead.submissionCount === 1) await notifyNewLead(lead).catch((e) => console.error("[notify] lead", e));
    });
    return json({
      ok: true,
      reference: booking.bookingRef,
      startsAt: booking.startsAt.toISOString(),
      status: booking.status,
      manageUrl: siteUrl(`/booking/${token}`),
    });
  } catch (err) {
    if (err instanceof SlotUnavailableError) return json({ ok: false, message: err.message, errors: { slot: err.message } }, 409);
    console.error("[booking] create failed", err);
    return json({ ok: false, message: "Something went wrong. Please try again." }, 500);
  }
}
