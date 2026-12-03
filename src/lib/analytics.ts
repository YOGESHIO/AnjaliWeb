export const EVENT_TYPES = [
  "PAGE_VIEW",
  "CTA_CLICK",
  "WHATSAPP_CLICK",
  "CALL_CLICK",
  "EMAIL_CLICK",
  "FORM_SUBMIT",
  "BOOKING_SUBMIT",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const CONSENT_COOKIE = "aea_consent";
export const VISITOR_COOKIE = "aea_vid";

export type ConsentState = {
  id: string;
  v: string; // policy version
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  ts: number;
};

export function parseConsent(raw: string | undefined | null): ConsentState | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw));
    if (typeof c?.id === "string" && typeof c?.analytics === "boolean") return c as ConsentState;
  } catch {
    /* ignore */
  }
  return null;
}
