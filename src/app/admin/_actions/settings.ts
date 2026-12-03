"use server";

import { audit } from "@/lib/audit";
import { DEFAULT_SETTINGS, getSettings, saveSettingsGroup, type Settings, type SettingsGroup } from "@/lib/settings";
import { SETTINGS_SPEC, type SettingField } from "@/lib/settings-schema";
import { normalizePhone } from "@/lib/validation";
import { FormError, bool, guarded, refreshAll, str, type ActionState } from "@/lib/admin-form";

function readField(fd: FormData, f: SettingField, errors: Record<string, string>): unknown {
  const v = str(fd, f.name, 5000);
  switch (f.type) {
    case "bool":
      return bool(fd, f.name);
    case "number": {
      const n = Number(v);
      if (!Number.isFinite(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
        errors[f.name] = `Enter a number between ${f.min ?? 0} and ${f.max ?? "∞"}.`;
        return 0;
      }
      return Math.round(n);
    }
    case "color":
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) errors[f.name] = "Use a hex colour like #142B4A.";
      return v.toUpperCase();
    case "time":
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) errors[f.name] = "Use HH:MM (24-hour).";
      return v;
    case "days":
      return fd
        .getAll(f.name)
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
        .sort();
    case "dates": {
      const list = v.split(/[\s,]+/).filter(Boolean);
      const bad = list.find((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d));
      if (bad) errors[f.name] = `"${bad}" is not a valid YYYY-MM-DD date.`;
      return [...new Set(list)].sort().slice(0, 366);
    }
    case "timezone":
      try {
        new Intl.DateTimeFormat("en", { timeZone: v });
      } catch {
        errors[f.name] = "Unknown time zone. Use an IANA name such as Asia/Kolkata.";
      }
      return v;
    case "email":
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[f.name] = "Enter a valid email address.";
      return v.toLowerCase();
    case "tel": {
      if (!v) return "";
      const e164 = normalizePhone(v, "IN");
      if (!e164) errors[f.name] = "Enter a valid phone number including the country code, e.g. +91 98XXXXXXXX.";
      return v; // stored as typed (readable on the site); validity checked above
    }
    case "url":
    case "image":
      if (v && !(v.startsWith("/") && !v.startsWith("//")) && !/^https:\/\/[^\s]+$/i.test(v)) errors[f.name] = "Enter a full https:// link.";
      return v;
    default:
      return v;
  }
}

export async function saveSettingsAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("settings:edit", async (admin) => {
    const group = str(fd, "group", 40) as SettingsGroup;
    const spec = SETTINGS_SPEC.find((g) => g.key === group);
    if (!spec || !(group in DEFAULT_SETTINGS)) throw new FormError("Unknown settings section.");

    const errors: Record<string, string> = {};
    const current = (await getSettings())[group] as Record<string, unknown>;
    const next: Record<string, unknown> = { ...current };
    for (const f of spec.fields) next[f.name] = readField(fd, f, errors);

    if (group === "booking") {
      const toMin = (t: unknown) => {
        const [h, m] = String(t).split(":").map(Number);
        return h * 60 + m;
      };
      if (!errors.dayEnd && !errors.dayStart && toMin(next.dayEnd) - toMin(next.dayStart) < Number(next.slotMinutes)) {
        errors.dayEnd = "The working day must be at least one demo long.";
      }
      if (!(next.workingDays as number[]).length) errors.workingDays = "Choose at least one working day.";
    }
    if (group === "contact" && next.mapEmbedUrl && !String(next.mapEmbedUrl).startsWith("https://www.google.com/maps/embed")) {
      errors.mapEmbedUrl = "Use the embed link from Google Maps (https://www.google.com/maps/embed?...).";
    }
    if (group === "analytics") {
      if (next.ga4MeasurementId && !/^G-[A-Z0-9]{4,15}$/i.test(String(next.ga4MeasurementId))) errors.ga4MeasurementId = "Should look like G-XXXXXXXXXX.";
      if (next.metaPixelId && !/^\d{6,20}$/.test(String(next.metaPixelId))) errors.metaPixelId = "Should contain digits only.";
    }
    if (group === "business" && !String(next.name).trim()) errors.name = "Business name is required.";

    if (Object.keys(errors).length) {
      return { ok: false, message: "Please correct the highlighted fields.", errors };
    }

    await saveSettingsGroup(group, next as Settings[typeof group]);
    const changed = spec.fields.filter((f) => JSON.stringify(current[f.name]) !== JSON.stringify(next[f.name])).map((f) => f.name);
    await audit(admin.id, "UPDATE", "settings", group, { fields: changed });
    refreshAll("settings");
    return { ok: true, message: `${spec.title} settings saved.` };
  });
}

