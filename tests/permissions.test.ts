import { describe, expect, it } from "vitest";
import { PERMISSIONS, can } from "@/lib/permissions";

describe("role-based permissions", () => {
  it("gives super admins every permission", () => {
    for (const p of PERMISSIONS) expect(can("SUPER_ADMIN", p)).toBe(true);
  });
  it("keeps user management for super admins only", () => {
    expect(can("ADMIN", "users:manage")).toBe(false);
    expect(can("EDITOR", "users:manage")).toBe(false);
  });
  it("prevents editors from seeing lead personal data", () => {
    for (const p of ["leads:view", "leads:edit", "leads:export", "bookings:view", "reports:view", "settings:edit"] as const) {
      expect(can("EDITOR", p)).toBe(false);
    }
    expect(can("EDITOR", "content:edit")).toBe(true);
    expect(can("EDITOR", "media:edit")).toBe(true);
  });
  it("denies unknown roles", () => {
    expect(can("HACKER", "dashboard:view")).toBe(false);
    expect(can(undefined, "dashboard:view")).toBe(false);
  });
});
