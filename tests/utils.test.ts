import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/csv";
import { buildIcs } from "@/lib/ics";
import { formatLeadNumber, slugify, videoEmbedUrl, youTubeId } from "@/lib/utils";
import { whatsappLink, telLink } from "@/lib/whatsapp";
import { parseZonedInput, toZonedInput } from "@/lib/dates";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";
import { sniffMime } from "@/lib/storage";

describe("csv", () => {
  it("escapes quotes, commas and newlines", () => {
    expect(csvCell('He said "hi", then left')).toBe('"He said ""hi"", then left"');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });
  it("neutralises spreadsheet formulas (CSV injection)", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toMatch(/^"'=/);
    expect(csvCell("+91 98765")).toBe("'+91 98765");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });
  it("starts with a UTF-8 BOM", () => {
    expect(toCsv(["a"], [[1]]).charCodeAt(0)).toBe(0xfeff);
  });
});

describe("ics", () => {
  it("builds a valid calendar with escaped text", () => {
    const ics = buildIcs([{ uid: "1@x", start: new Date("2026-12-07T04:30:00Z"), end: new Date("2026-12-07T05:00:00Z"), summary: "Demo; with, commas", description: "Line1\nLine2" }]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261207T043000Z");
    expect(ics).toContain("SUMMARY:Demo\\; with\\, commas");
    expect(ics).toContain("DESCRIPTION:Line1\\nLine2");
    expect(ics.endsWith("\r\n")).toBe(true);
  });
});

describe("utils", () => {
  it("slugifies titles", () => {
    expect(slugify("English for Working Professionals!")).toBe("english-for-working-professionals");
  });
  it("formats lead numbers", () => {
    expect(formatLeadNumber(12)).toBe("AEA-00012");
  });
  it("converts YouTube links to privacy-friendly embeds", () => {
    expect(youTubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
  });
  it("builds WhatsApp and tel links only for real numbers", () => {
    expect(whatsappLink("+91 98765 43210", "Hello")).toBe("https://wa.me/919876543210?text=Hello");
    expect(whatsappLink("")).toBeNull();
    expect(telLink("+91 98765 43210")).toBe("tel:+919876543210");
  });
});

describe("dates", () => {
  it("round-trips wall-clock times in a time zone", () => {
    const d = parseZonedInput("2026-12-07T10:00", "Asia/Kolkata")!;
    expect(d.toISOString()).toBe("2026-12-07T04:30:00.000Z");
    expect(toZonedInput(d, "Asia/Kolkata")).toBe("2026-12-07T10:00");
    expect(parseZonedInput("not a date", "Asia/Kolkata")).toBeNull();
  });
});

describe("rateLimit", () => {
  it("blocks after the limit within the window", () => {
    resetRateLimits();
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000).ok).toBe(true);
    expect(rateLimit("k", 3, 60_000).ok).toBe(false);
  });
});

describe("upload type sniffing", () => {
  it("detects real file types from content, not names", () => {
    expect(sniffMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("image/jpeg");
    expect(sniffMime(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe("image/png");
    expect(sniffMime(Buffer.from("<svg onload=alert(1)>   "))).toBeNull();
    expect(sniffMime(Buffer.from("#!/bin/sh\nrm -rf /"))).toBeNull();
  });
});
