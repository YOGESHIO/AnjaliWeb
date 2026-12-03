import { digitsOnly } from "@/lib/utils";

/** Builds a wa.me click-to-chat link. Returns null if no number is configured. */
export function whatsappLink(number: string | null | undefined, message?: string) {
  const digits = digitsOnly(number || "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function telLink(number: string | null | undefined) {
  const clean = (number || "").replace(/[^\d+]/g, "");
  return clean.length >= 8 ? `tel:${clean}` : null;
}

/** Page/course specific prefilled WhatsApp message. */
export function whatsappMessageFor(defaultMessage: string, programTitle?: string) {
  if (!programTitle) return defaultMessage;
  return `Hello Anjali, I visited your website and would like to know more about your "${programTitle}" program.`;
}
