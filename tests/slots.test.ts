import { describe, expect, it } from "vitest";
import { generateSlots, isValidSlot, type SlotConfig } from "@/lib/slots";

const cfg: SlotConfig = {
  timezone: "Asia/Kolkata",
  workingDays: [1, 2, 3, 4, 5, 6],
  dayStart: "10:00",
  dayEnd: "12:00",
  slotMinutes: 30,
  bufferMinutes: 15,
  minNoticeHours: 0,
  maxDaysAhead: 7,
  blockedDates: [],
};

// Monday 7 Dec 2026, 08:00 IST
const now = new Date("2026-12-07T02:30:00Z");

describe("generateSlots", () => {
  it("creates slots inside working hours in the business time zone", () => {
    const slots = generateSlots(cfg, now);
    const monday = slots.filter((s) => s.toISOString().startsWith("2026-12-07"));
    // 10:00, 10:45, 11:15? step = 45 → 10:00, 10:45, 11:30 (ends 12:00)
    expect(monday.map((s) => s.toISOString())).toEqual(["2026-12-07T04:30:00.000Z", "2026-12-07T05:15:00.000Z", "2026-12-07T06:00:00.000Z"]);
  });

  it("skips non-working days and blocked dates", () => {
    const slots = generateSlots({ ...cfg, blockedDates: ["2026-12-08"] }, now);
    const keys = new Set(slots.map((s) => s.toISOString().slice(0, 10)));
    expect(keys.has("2026-12-08")).toBe(false); // blocked
    expect(keys.has("2026-12-13")).toBe(false); // Sunday
    expect(keys.has("2026-12-12")).toBe(true); // Saturday
  });

  it("respects minimum notice and taken slots", () => {
    const taken = new Set(["2026-12-07T05:15:00.000Z"]);
    const slots = generateSlots({ ...cfg, minNoticeHours: 2.5 }, now, taken).map((s) => s.toISOString());
    expect(slots).not.toContain("2026-12-07T04:30:00.000Z"); // within notice
    expect(slots).not.toContain("2026-12-07T05:15:00.000Z"); // taken
    expect(slots).toContain("2026-12-07T06:00:00.000Z");
  });

  it("validates exact slot starts only", () => {
    expect(isValidSlot(cfg, new Date("2026-12-07T04:30:00Z"), now)).toBe(true);
    expect(isValidSlot(cfg, new Date("2026-12-07T04:31:00Z"), now)).toBe(false);
    expect(isValidSlot(cfg, new Date("2026-12-13T04:30:00Z"), now)).toBe(false);
  });
});
