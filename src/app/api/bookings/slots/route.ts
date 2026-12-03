import { json } from "@/lib/api";
import { availableSlots } from "@/lib/bookings";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function GET() {
  const ip = await clientIp();
  if (!rateLimit(`slots:${ip}`, 60, 60_000).ok) return json({ message: "Too many requests" }, 429);
  const s = await getSettings();
  const slots = await availableSlots();
  return json({ slots: slots.map((d) => d.toISOString()), timezone: s.booking.timezone, slotMinutes: s.booking.slotMinutes });
}
