import { z } from "zod";
import { db } from "@/lib/db";
import { json, readJson } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, isSameOrigin } from "@/lib/request";

const schema = z.object({
  consentId: z.string().regex(/^[a-f0-9]{32}$/),
  analytics: z.boolean(),
  marketing: z.boolean(),
  functional: z.boolean(),
  action: z.enum(["ACCEPT_ALL", "REJECT_ALL", "CUSTOM", "UPDATE", "WITHDRAW"]),
  policyVersion: z.string().max(20),
});

/** Records the visitor's consent choice (no IP or personal data) as proof of consent. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ ok: false }, 403);
  const ip = await clientIp();
  if (!rateLimit(`consent:${ip}`, 20, 60_000).ok) return json({ ok: false }, 429);
  let body: unknown;
  try {
    body = await readJson(req, 1000);
  } catch {
    return json({ ok: false }, 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ ok: false }, 422);
  await db.cookieConsent.create({ data: parsed.data });
  return json({ ok: true });
}
