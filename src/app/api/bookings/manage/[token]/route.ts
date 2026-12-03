import { after } from "next/server";
import { z } from "zod";
import { json, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, isSameOrigin } from "@/lib/request";
import { SlotUnavailableError, findBookingByToken, rescheduleBooking, setBookingStatus } from "@/lib/bookings";
import { notifyBooking } from "@/lib/notify";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel"), reason: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("reschedule"), slot: z.string().datetime() }),
]);

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  if (!isSameOrigin(req)) return json({ ok: false, message: "Invalid request origin." }, 403);
  const ip = await clientIp();
  if (!rateLimit(`manage:${ip}`, 10, 10 * 60_000).ok) return json({ ok: false, message: "Too many requests." }, 429);

  const { token } = await ctx.params;
  const booking = await findBookingByToken(token);
  if (!booking) return json({ ok: false, message: "Booking not found." }, 404);
  if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return json({ ok: false, message: "This booking can no longer be changed." }, 400);
  }

  let body: unknown;
  try {
    body = await readJson(req, 4000);
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ ok: false, message: "Invalid request." }, 422);

  try {
    if (parsed.data.action === "cancel") {
      const updated = await setBookingStatus(booking.id, "CANCELLED", { reason: parsed.data.reason || "Cancelled by visitor" });
      after(() => notifyBooking(updated, "cancelled").catch((e) => console.error(e)));
      return json({ ok: true, status: updated.status });
    }
    const updated = await rescheduleBooking(booking.id, new Date(parsed.data.slot), { byAdmin: false });
    after(() => notifyBooking(updated, "rescheduled", token).catch((e) => console.error(e)));
    return json({ ok: true, status: updated.status, startsAt: updated.startsAt.toISOString() });
  } catch (err) {
    if (err instanceof SlotUnavailableError) return json({ ok: false, message: err.message }, 409);
    console.error("[booking] manage failed", err);
    return json({ ok: false, message: "Something went wrong." }, 500);
  }
}
