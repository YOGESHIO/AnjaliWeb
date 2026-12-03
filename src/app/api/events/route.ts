import { cookies, headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { json, readJson } from "@/lib/api";
import { EVENT_TYPES, CONSENT_COOKIE, VISITOR_COOKIE, parseConsent } from "@/lib/analytics";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, deviceFromUA, geoCountry } from "@/lib/request";

const schema = z.object({
  type: z.enum(EVENT_TYPES),
  path: z.string().max(300).startsWith("/"),
  label: z.string().max(120).optional(),
  referrer: z.string().max(500).optional(),
  utmSource: z.string().max(120).optional(),
});

const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|preview|fetch/i;

/**
 * First-party analytics. No IP addresses or contact details are stored. A pseudonymous
 * visitor id is attached only if the visitor has granted analytics consent.
 */
export async function POST(req: Request) {
  const h = await headers();
  const ua = h.get("user-agent");
  if (!ua || BOT_UA.test(ua)) return json({ ok: true });
  const ip = await clientIp();
  if (!rateLimit(`events:${ip}`, 120, 60_000).ok) return json({ ok: false }, 429);

  let body: unknown;
  try {
    body = await readJson(req, 2000);
  } catch {
    return json({ ok: false }, 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ ok: false }, 422);
  const e = parsed.data;
  if (e.path.startsWith("/admin")) return json({ ok: true });

  const jar = await cookies();
  const consent = parseConsent(jar.get(CONSENT_COOKIE)?.value);
  const vid = consent?.analytics ? jar.get(VISITOR_COOKIE)?.value : undefined;

  let referrerHost: string | null = null;
  if (e.referrer) {
    try {
      const host = new URL(e.referrer).hostname;
      const self = h.get("host")?.split(":")[0];
      if (host && host !== self) referrerHost = host.replace(/^www\./, "");
    } catch {
      /* ignore */
    }
  }

  await db.visitorEvent.create({
    data: {
      type: e.type,
      path: e.path.split("?")[0],
      label: e.label || null,
      visitorId: vid && /^[a-f0-9]{32}$/.test(vid) ? vid : null,
      referrerHost,
      utmSource: e.utmSource || null,
      device: deviceFromUA(ua),
      country: await geoCountry(),
    },
  });
  return json({ ok: true });
}
