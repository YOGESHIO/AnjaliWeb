import "server-only";
import { unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AuthError, requireAdmin, type CurrentAdmin } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { invalidate } from "@/lib/cache";

/** Result returned by every admin server action (consumed by <ActionForm>). */
export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string>; data?: Record<string, string> } | null;

export class FormError extends Error {
  constructor(
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}

/**
 * Wraps an admin server action: verifies the session and permission, converts thrown
 * errors into a form-friendly result, and lets Next.js redirects pass through.
 */
export async function guarded(
  permission: Permission | null,
  fn: (admin: CurrentAdmin) => Promise<ActionState | void>,
): Promise<ActionState> {
  try {
    const admin = await requireAdmin(permission ?? undefined);
    const result = await fn(admin);
    return result ?? { ok: true, message: "Saved." };
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof AuthError) return { ok: false, message: "You do not have permission to do that. Please sign in again." };
    if (err instanceof FormError) return { ok: false, message: err.message, errors: err.errors };
    console.error("[admin action]", err);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/** Refresh admin pages and clear the public in-process cache after content changes. */
export function refreshAll(cachePrefix?: string) {
  invalidate(cachePrefix);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// FormData readers (always bounded, always strings)
// ---------------------------------------------------------------------------

export function str(fd: FormData, name: string, max = 5000): string {
  const v = fd.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function optStr(fd: FormData, name: string, max = 5000): string | null {
  return str(fd, name, max) || null;
}

export function bool(fd: FormData, name: string): boolean {
  const v = fd.get(name);
  return v === "on" || v === "true" || v === "1";
}

export function int(fd: FormData, name: string, fallback = 0, min = -1_000_000, max = 1_000_000): number {
  const n = Number.parseInt(str(fd, name, 20), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Textarea with one item per line. */
export function lines(fd: FormData, name: string, maxItems = 50, maxLen = 500): string[] {
  return str(fd, name, 50_000)
    .split(/\r?\n/)
    .map((l) => l.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

/** Hidden input holding a JSON array of objects with string fields (from <ObjectListEditor>). */
export function objectList(fd: FormData, name: string, keys: string[], maxItems = 30): Record<string, string>[] {
  let raw: unknown;
  try {
    raw = JSON.parse(str(fd, name, 100_000) || "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, maxItems)
    .map((item) => {
      const o: Record<string, string> = {};
      for (const k of keys) {
        const v = (item as Record<string, unknown>)?.[k];
        o[k] = typeof v === "string" ? v.trim().slice(0, 2000) : "";
      }
      return o;
    })
    .filter((o) => Object.values(o).some(Boolean));
}

/** Accepts site-relative paths (/media/...) and http(s) URLs. */
export function urlOrPath(fd: FormData, name: string, label: string): string | null {
  const v = str(fd, name, 1000);
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  try {
    const u = new URL(v);
    if (u.protocol === "https:" || u.protocol === "http:") return v;
  } catch {
    /* fall through */
  }
  throw new FormError(`${label} must be a valid link (https://…) or an uploaded file.`, { [name]: "Enter a valid URL." });
}

export function required(value: string, name: string, label: string) {
  if (!value) throw new FormError(`${label} is required.`, { [name]: `${label} is required.` });
  return value;
}
