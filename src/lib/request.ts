import { cookies, headers } from "next/headers";
import { CONSENT_COOKIE, VISITOR_COOKIE, parseConsent } from "@/lib/analytics";

/** Best-effort client IP, used only transiently for rate limiting (never stored). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  if (process.env.TRUST_PROXY !== "false") {
    const fwd = h.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0].trim();
    const real = h.get("x-real-ip") || h.get("cf-connecting-ip");
    if (real) return real;
  }
  return "local";
}

/** Country from hosting provider geo headers (Vercel / Cloudflare). No IP lookup is performed. */
export async function geoCountry(): Promise<string | null> {
  const h = await headers();
  const c = h.get("x-vercel-ip-country") || h.get("cf-ipcountry");
  return c && /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null;
}

export function deviceFromUA(ua: string | null): "mobile" | "tablet" | "desktop" {
  if (!ua) return "desktop";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * CSRF defence for JSON route handlers: require same-origin requests.
 * (Server Actions already enforce an Origin check in Next.js.)
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** The pseudonymous analytics id, only when the visitor has granted analytics consent. */
export async function consentedVisitorId(): Promise<string | null> {
  const jar = await cookies();
  const consent = parseConsent(jar.get(CONSENT_COOKIE)?.value);
  const vid = consent?.analytics ? jar.get(VISITOR_COOKIE)?.value : undefined;
  return vid && /^[a-f0-9]{32}$/.test(vid) ? vid : null;
}
