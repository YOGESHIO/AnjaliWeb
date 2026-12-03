import { db } from "@/lib/db";
import { buildIcs } from "@/lib/ics";
import { safeEqual } from "@/lib/crypto";
import { countryName } from "@/lib/countries";

/** Private iCalendar feed of upcoming demo bookings (subscribe from Google/Apple/Outlook). */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const expected = process.env.CALENDAR_FEED_TOKEN;
  if (!expected || expected.length < 16 || !safeEqual(token, expected)) return new Response("Not found", { status: 404 });

  const bookings = await db.demoBooking.findMany({
    where: { startsAt: { gte: new Date(Date.now() - 30 * 86400_000) }, status: { in: ["PENDING", "CONFIRMED", "RESCHEDULED", "COMPLETED"] } },
    orderBy: { startsAt: "asc" },
    take: 1000,
  });
  const ics = buildIcs(
    bookings.map((b) => ({
      uid: `${b.id}@anjali-english-academy`,
      start: b.startsAt,
      end: b.endsAt,
      summary: `${b.status === "PENDING" ? "[Pending] " : ""}Demo: ${b.fullName}`,
      description: `${b.bookingRef}\n${b.programInterest ?? "General"}\n${b.phone} · ${b.email}\n${countryName(b.country)} · ${b.mode}\nVisitor time zone: ${b.visitorTimezone}`,
      location: b.meetingLink ?? (b.mode === "OFFLINE" ? "In person" : "Online"),
      status: b.status === "PENDING" ? "TENTATIVE" : "CONFIRMED",
    })),
    "Anjali Academy – Demo Classes",
  );
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, no-store" } });
}
