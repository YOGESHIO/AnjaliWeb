import { db } from "@/lib/db";
import { cached, invalidate } from "@/lib/cache";

/**
 * Website settings are stored in the website_settings table as JSON, one row per group.
 * Defaults below are used for any missing value. Contact details are intentionally
 * empty: they must be configured by the admin (we never invent them).
 */
export const DEFAULT_SETTINGS = {
  business: {
    name: "Anjali English Academy",
    tagline: "English Communication & Personality Development",
    founderName: "Anjali",
    yearsExperience: "10+",
    logoUrl: "",
    city: "Bhopal",
    region: "Madhya Pradesh",
    countryCode: "IN",
    addressLine: "",
    postalCode: "",
    showAddress: false,
  },
  contact: {
    phone: "",
    whatsapp: "",
    email: "",
    hours: "Monday to Saturday, 10:00 AM – 7:00 PM IST",
    adminNotificationEmail: "",
    whatsappDefaultMessage:
      "Hello Anjali, I visited your website and would like to know more about your English Speaking and Personality Development programs.",
    mapEmbedUrl: "",
  },
  social: {
    instagram: "",
    facebook: "",
    linkedin: "",
    youtube: "",
    x: "",
  },
  seo: {
    defaultTitle: "Anjali English Academy | English Speaking & Personality Development in Bhopal and Online",
    titleTemplate: "%s | Anjali English Academy",
    defaultDescription:
      "Personalised English speaking, communication and personality development coaching by Anjali, with 10+ years of training experience. Online classes worldwide, classes in Bhopal and on-site training wherever your organisation needs it.",
    keywords:
      "English Speaking Classes in Bhopal, Online English Speaking Classes, English Communication Training, One-to-One English Coaching, Personality Development Classes, Corporate Communication Training, Executive Personality Development, Spoken English for Working Professionals",
    ogImageUrl: "",
    googleSiteVerification: "",
  },
  analytics: {
    ga4MeasurementId: "",
    metaPixelId: "",
  },
  booking: {
    timezone: "Asia/Kolkata",
    /** 0 = Sunday ... 6 = Saturday */
    workingDays: [1, 2, 3, 4, 5, 6] as number[],
    dayStart: "10:00",
    dayEnd: "19:00",
    slotMinutes: 30,
    bufferMinutes: 15,
    minNoticeHours: 12,
    maxDaysAhead: 30,
    /** YYYY-MM-DD dates (business time zone) when no demos are offered */
    blockedDates: [] as string[],
    autoConfirm: false,
    defaultMeetingLink: "",
  },
  notifications: {
    emailAdminOnLead: true,
    emailVisitorAck: true,
    whatsappAdminAlert: false,
  },
  branding: {
    navy: "#142B4A",
    royal: "#2563EB",
    warmWhite: "#FAFAF7",
    gold: "#C9A45C",
    ink: "#202938",
  },
  privacy: {
    leadRetentionMonths: 24,
    eventRetentionMonths: 14,
    consentVersion: "2026-12",
  },
};

export type Settings = typeof DEFAULT_SETTINGS;
export type SettingsGroup = keyof Settings;
export const SETTINGS_GROUPS = Object.keys(DEFAULT_SETTINGS) as SettingsGroup[];

function merge<T extends object>(defaults: T, value: unknown): T {
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const key of Object.keys(defaults)) {
    const v = (value as Record<string, unknown>)[key];
    if (v !== undefined && v !== null) out[key] = v;
  }
  return out as T;
}

export async function getSettings(): Promise<Settings> {
  return cached("settings", async () => {
    const rows = await db.websiteSetting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const result = {} as Record<string, unknown>;
    for (const group of SETTINGS_GROUPS) {
      result[group] = merge(DEFAULT_SETTINGS[group] as object, map.get(group));
    }
    return result as Settings;
  });
}

export async function saveSettingsGroup<G extends SettingsGroup>(group: G, value: Settings[G]) {
  await db.websiteSetting.upsert({
    where: { key: group },
    create: { key: group, value: value as object },
    update: { value: value as object },
  });
  invalidate("settings");
}

/** Public, non-sensitive subset of settings that is safe to send to the browser. */
export function publicSettings(s: Settings) {
  return {
    businessName: s.business.name,
    founderName: s.business.founderName,
    phone: s.contact.phone,
    whatsapp: s.contact.whatsapp,
    email: s.contact.email,
    whatsappDefaultMessage: s.contact.whatsappDefaultMessage,
    ga4MeasurementId: s.analytics.ga4MeasurementId,
    metaPixelId: s.analytics.metaPixelId,
    consentVersion: s.privacy.consentVersion,
  };
}
export type PublicSettings = ReturnType<typeof publicSettings>;
