import { describe, expect, it } from "vitest";
import { bookingSchema, enquirySchema, looksLikeBot, normalizePhone } from "@/lib/validation";

const base = { fullName: "Riya Sharma", phone: "98765 43210", country: "IN", consent: true };

describe("normalizePhone", () => {
  it("formats valid Indian and international numbers as E.164", () => {
    expect(normalizePhone("98765 43210", "IN")).toBe("+919876543210");
    expect(normalizePhone("+44 7911 123456", "IN")).toBe("+447911123456");
    expect(normalizePhone("(415) 555-2671", "US")).toBe("+14155552671");
  });
  it("rejects invalid numbers", () => {
    expect(normalizePhone("12345", "IN")).toBeNull();
    expect(normalizePhone("", "IN")).toBeNull();
  });
});

describe("enquirySchema", () => {
  it("accepts a minimal valid enquiry", () => {
    expect(enquirySchema.safeParse(base).success).toBe(true);
  });
  it("requires consent", () => {
    const r = enquirySchema.safeParse({ ...base, consent: false });
    expect(r.success).toBe(false);
  });
  it("requires guardian details and consent for school students", () => {
    const r = enquirySchema.safeParse({ ...base, formType: "school" });
    expect(r.success).toBe(false);
    const paths = r.success ? [] : r.error.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["guardianName", "studentName", "guardianConsent"]));
    expect(enquirySchema.safeParse({ ...base, formType: "school", guardianName: "Meena Sharma", studentName: "Aarav", guardianConsent: true }).success).toBe(true);
  });
  it("requires company and business email for corporate enquiries", () => {
    const r = enquirySchema.safeParse({ ...base, formType: "corporate" });
    expect(r.success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, formType: "corporate", companyName: "Acme Pvt Ltd", email: "hr@acme.example" }).success).toBe(true);
  });
  it("rejects a filled honeypot", () => {
    expect(enquirySchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
  });
  it("rejects unknown countries and invalid phones", () => {
    expect(enquirySchema.safeParse({ ...base, country: "XX" }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, phone: "11111" }).success).toBe(false);
  });
});

describe("bookingSchema", () => {
  const booking = { ...base, email: "riya@example.com", slot: "2026-12-07T04:30:00.000Z", timezone: "Europe/London" };
  it("accepts a valid booking", () => {
    expect(bookingSchema.safeParse(booking).success).toBe(true);
  });
  it("rejects invalid time zones and slots", () => {
    expect(bookingSchema.safeParse({ ...booking, timezone: "Mars/Base" }).success).toBe(false);
    expect(bookingSchema.safeParse({ ...booking, slot: "tomorrow" }).success).toBe(false);
  });
  it("requires guardian name for minors", () => {
    expect(bookingSchema.safeParse({ ...booking, isMinor: true }).success).toBe(false);
  });
});

describe("looksLikeBot", () => {
  it("flags honeypot and instant submissions", () => {
    expect(looksLikeBot({ website: "x" })).toBe(true);
    expect(looksLikeBot({ startedAt: Date.now() })).toBe(true);
    expect(looksLikeBot({ startedAt: Date.now() - 10_000 })).toBe(false);
  });
});
