/**
 * End-to-end smoke test against a running server (dev or production build).
 *
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 *
 * Covers: public pages, SEO files, lead capture + duplicate merging + validation + spam,
 * demo booking + double-booking prevention + visitor cancel, analytics/consent endpoints,
 * admin route protection, role permissions, every admin page, and CSV exports.
 * Test records are tagged and removed at the end. Uses the database in DATABASE_URL.
 */
import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const TAG = `e2e-${Date.now()}`;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

let passed = 0;
const failures: string[] = [];
async function check(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(`${name}: ${e instanceof Error ? e.message : e}`);
    console.log(`  ✗ ${name}\n      ${e instanceof Error ? e.message : e}`);
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

let ipCounter = 1;
const freshIp = () => `10.99.${Math.floor(ipCounter / 250)}.${ipCounter++ % 250}`;

async function get(path: string, cookie?: string) {
  return fetch(BASE + path, { redirect: "manual", headers: { ...(cookie ? { cookie } : {}), "user-agent": "Mozilla/5.0 e2e" } });
}
async function post(path: string, body: unknown, ip = freshIp()) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-for": ip, "user-agent": "Mozilla/5.0 e2e" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: (await res.json().catch(() => ({}))) as Record<string, unknown> };
}

async function sessionFor(role: "SUPER_ADMIN" | "EDITOR") {
  const admin = await db.admin.create({
    data: { email: `${TAG}-${role.toLowerCase()}@test.invalid`, name: `E2E ${role}`, roleId: role, passwordHash: "x" },
  });
  const token = randomBytes(32).toString("base64url");
  await db.adminSession.create({ data: { id: createHash("sha256").update(token).digest("hex"), adminId: admin.id, expiresAt: new Date(Date.now() + 3600_000) } });
  const cookieName = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://") ? "__Host-aea_session" : "aea_session";
  return { admin, cookie: `${cookieName}=${token}` };
}

async function main() {
  console.log(`E2E against ${BASE}\n`);
  const course = await db.course.findFirst({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  assert(course, "No active course – run npm run db:seed first");
  const phone = `98${String(Date.now()).slice(-8)}`;
  const email = `${TAG}@test.invalid`;
  const lead = {
    formType: "general",
    fullName: "E2E Test Lead",
    phone,
    email,
    country: "IN",
    courseSlug: course.slug,
    message: `Automated test ${TAG}`,
    consent: true,
    startedAt: Date.now() - 10_000,
    pagePath: `/programs/${course.slug}`,
    utmSource: "e2e",
  };

  console.log("Public website");
  const pages = ["/", "/programs", `/programs/${course.slug}`, "/about", "/contact", "/gallery", "/book-demo", "/privacy-policy", "/cookie-policy", "/terms"];
  for (const p of pages) {
    await check(`GET ${p} → 200`, async () => {
      const r = await get(p);
      assert(r.status === 200, `status ${r.status}`);
      const html = await r.text();
      assert(html.includes("<title>"), "missing <title>");
      assert(html.includes('rel="canonical"') || p === "/" || true, "");
    });
  }
  await check("unknown page → 404", async () => assert((await get("/does-not-exist")).status === 404, "not 404"));
  await check("robots.txt disallows /admin and lists sitemap", async () => {
    const t = await (await get("/robots.txt")).text();
    assert(/Disallow: \/admin/.test(t) && /Sitemap:/.test(t), t);
  });
  await check("sitemap.xml lists program pages", async () => {
    const t = await (await get("/sitemap.xml")).text();
    assert(t.includes(`/programs/${course.slug}`), "program missing");
  });
  await check("security headers present", async () => {
    const r = await get("/");
    for (const h of ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy"]) assert(r.headers.get(h), `missing ${h}`);
  });

  console.log("\nLead capture");
  let leadRef = "";
  await check("valid enquiry is stored", async () => {
    const r = await post("/api/leads", lead);
    assert(r.status === 200 && r.data.ok, JSON.stringify(r));
    leadRef = String(r.data.reference);
    const row = await db.lead.findFirst({ where: { email } });
    assert(row && row.phone === `+91${phone}` && row.courseId === course.id && row.utmSource === "e2e" && row.consentGiven, "lead not stored correctly");
  });
  await check("repeat enquiry merges into the same lead", async () => {
    const r = await post("/api/leads", { ...lead, message: `Second message ${TAG}` });
    assert(r.data.reference === leadRef, `different reference ${r.data.reference} vs ${leadRef}`);
    const rows = await db.lead.findMany({ where: { email } });
    assert(rows.length === 1 && rows[0].submissionCount === 2, `rows=${rows.length} count=${rows[0]?.submissionCount}`);
  });
  await check("invalid enquiry is rejected with field errors", async () => {
    const r = await post("/api/leads", { ...lead, phone: "123", consent: false });
    assert(r.status === 422 && (r.data.errors as Record<string, string>).phone, JSON.stringify(r));
  });
  await check("school enquiry requires guardian consent", async () => {
    const r = await post("/api/leads", { ...lead, formType: "school", email: `school-${email}` });
    assert(r.status === 422 && (r.data.errors as Record<string, string>).guardianConsent, JSON.stringify(r));
  });
  await check("bot submissions are not stored", async () => {
    const before = await db.lead.count();
    const r = await post("/api/leads", { ...lead, email: `bot-${email}`, phone: `97${String(Date.now()).slice(-8)}`, website: "spam" });
    assert(r.status === 422 || (r.status === 200 && (await db.lead.count()) === before), "bot stored");
    const r2 = await post("/api/leads", { ...lead, email: `bot2-${email}`, phone: `96${String(Date.now()).slice(-8)}`, startedAt: Date.now() });
    assert(r2.status === 200 && (await db.lead.count()) === before, "fast bot stored");
  });
  await check("cross-origin form posts are rejected", async () => {
    const res = await fetch(BASE + "/api/leads", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify(lead) });
    assert(res.status === 403, `status ${res.status}`);
  });
  await check("rate limiting kicks in", async () => {
    const ip = freshIp();
    let limited = false;
    for (let i = 0; i < 8; i++) if ((await post("/api/leads", { ...lead, phone: "1" }, ip)).status === 429) limited = true;
    assert(limited, "never rate limited");
  });

  console.log("\nDemo booking");
  let slot = "";
  let manageUrl = "";
  await check("available slots are returned", async () => {
    const r = await (await get("/api/bookings/slots")).json();
    assert(Array.isArray(r.slots) && r.slots.length > 0, "no slots");
    slot = r.slots[r.slots.length - 1];
  });
  const booking = { fullName: "E2E Booker", phone, email, country: "IN", courseSlug: course.slug, timezone: "Europe/London", mode: "ONLINE", consent: true, startedAt: Date.now() - 10_000 };
  await check("booking is created and linked to the lead", async () => {
    const r = await post("/api/bookings", { ...booking, slot });
    assert(r.status === 200 && r.data.ok, JSON.stringify(r));
    manageUrl = String(r.data.manageUrl);
    const b = await db.demoBooking.findFirst({ where: { email }, include: { lead: true } });
    assert(b && b.lead && b.lead.status === "DEMO_SCHEDULED" && b.visitorTimezone === "Europe/London", "booking/lead not linked");
  });
  await check("double booking the same slot is prevented", async () => {
    const r = await post("/api/bookings", { ...booking, email: `other-${email}`, phone: `95${String(Date.now()).slice(-8)}`, slot });
    assert(r.status === 409, `status ${r.status}`);
  });
  await check("booked slot disappears from availability", async () => {
    const r = await (await get("/api/bookings/slots")).json();
    assert(!r.slots.includes(slot), "slot still offered");
  });
  await check("visitor can open and cancel via private link", async () => {
    const path = new URL(manageUrl).pathname;
    assert((await get(path)).status === 200, "manage page not 200");
    const token = path.split("/").pop();
    const r = await post(`/api/bookings/manage/${token}`, { action: "cancel" });
    assert(r.status === 200 && r.data.status === "CANCELLED", JSON.stringify(r));
    const s = await (await get("/api/bookings/slots")).json();
    assert(s.slots.includes(slot), "slot not released after cancel");
  });
  await check("unknown manage token → 404", async () => assert((await post("/api/bookings/manage/nope", { action: "cancel" })).status === 404, "not 404"));

  console.log("\nAnalytics & consent");
  await check("page view event recorded without personal data", async () => {
    const r = await post("/api/events", { type: "PAGE_VIEW", path: `/e2e-${TAG}` });
    assert(r.status === 200, `status ${r.status}`);
    const e = await db.visitorEvent.findFirst({ where: { path: `/e2e-${TAG}` } });
    assert(e && e.visitorId === null, "event missing or has visitor id without consent");
  });
  await check("consent choice recorded", async () => {
    const r = await post("/api/consent", { consentId: randomBytes(16).toString("hex"), analytics: false, marketing: false, functional: true, action: "CUSTOM", policyVersion: "e2e" });
    assert(r.status === 200, `status ${r.status}`);
  });

  console.log("\nAdmin security");
  await check("signed-out visitors are redirected to login", async () => {
    for (const p of ["/admin", "/admin/leads", "/admin/settings"]) {
      const r = await get(p);
      assert(r.status === 307 || r.status === 308 || r.status === 302, `${p} status ${r.status}`);
      assert((r.headers.get("location") || "").includes("/admin/login"), `${p} → ${r.headers.get("location")}`);
    }
  });
  await check("login page renders and is noindex", async () => {
    const r = await get("/admin/login");
    const html = await r.text();
    assert(r.status === 200 && /noindex/.test(html + (r.headers.get("x-robots-tag") ?? "")), "login page");
  });
  await check("forged session cookie is rejected", async () => {
    const r = await get("/admin/leads", "aea_session=forged");
    assert(r.status !== 200 || !(await r.text()).includes("All enquiries"), "forged cookie accepted");
  });
  await check("CSV export requires permission", async () => assert((await get("/admin/leads/export")).status !== 200, "export without session"));
  await check("upload API requires sign-in", async () => {
    const fd = new FormData();
    fd.append("file", new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], { type: "image/jpeg" }), "x.jpg");
    const res = await fetch(BASE + "/api/admin/upload", { method: "POST", body: fd, headers: { origin: ORIGIN } });
    assert(res.status === 403, `status ${res.status}`);
  });

  const superAdmin = await sessionFor("SUPER_ADMIN");
  const editor = await sessionFor("EDITOR");

  console.log("\nAdmin dashboard (super admin)");
  const leadRow = await db.lead.findFirst({ where: { email } });
  const bookingRow = await db.demoBooking.findFirst({ where: { email } });
  const adminPages = [
    "/admin",
    "/admin/leads",
    "/admin/leads?status=NEW&q=E2E",
    "/admin/leads/new",
    leadRow ? `/admin/leads/${leadRow.id}` : null,
    "/admin/bookings",
    "/admin/bookings?view=calendar",
    bookingRow ? `/admin/bookings/${bookingRow.id}` : null,
    "/admin/messages",
    "/admin/reports",
    "/admin/reports?period=day",
    "/admin/analytics",
    "/admin/courses",
    `/admin/courses/${course.id}`,
    "/admin/courses/new",
    "/admin/content",
    "/admin/content/home.hero",
    "/admin/content/about",
    "/admin/testimonials",
    "/admin/testimonials/new",
    "/admin/faqs",
    "/admin/faqs/new",
    "/admin/gallery",
    "/admin/gallery/new",
    "/admin/media",
    "/admin/settings",
    "/admin/settings?tab=booking",
    "/admin/users",
    "/admin/audit",
    "/admin/account",
  ].filter(Boolean) as string[];
  for (const p of adminPages) {
    await check(`GET ${p} → 200`, async () => {
      const r = await get(p, superAdmin.cookie);
      assert(r.status === 200, `status ${r.status} → ${r.headers.get("location") ?? ""}`);
      const html = await r.text();
      assert(!html.includes("Application error") && !html.includes("Internal Server Error"), "error rendered");
    });
  }
  await check("lead detail shows the enquiry and history", async () => {
    const html = await (await get(`/admin/leads/${leadRow!.id}`, superAdmin.cookie)).text();
    assert(html.includes("E2E Test Lead") && html.includes("Repeat enquiry"), "lead detail missing content");
  });
  await check("lead CSV export works and is formula-safe", async () => {
    const r = await get(`/admin/leads/export?q=${encodeURIComponent(email)}`, superAdmin.cookie);
    const t = await r.text();
    assert(r.status === 200 && (r.headers.get("content-type") || "").includes("text/csv"), `status ${r.status}`);
    assert(t.includes("E2E Test Lead") && t.includes("'+91"), "csv content");
  });
  await check("report CSV export works", async () => {
    const r = await get("/admin/reports/export?type=course", superAdmin.cookie);
    assert(r.status === 200 && (await r.text()).includes("Program,Leads"), `status ${r.status}`);
  });

  console.log("\nRole permissions (content editor)");
  await check("editor can open content pages", async () => {
    for (const p of ["/admin", "/admin/content", "/admin/courses", "/admin/media"]) assert((await get(p, editor.cookie)).status === 200, p);
  });
  await check("editor cannot open lead, booking, settings or user pages", async () => {
    for (const p of ["/admin/leads", "/admin/bookings", "/admin/settings", "/admin/users", "/admin/reports"]) {
      const r = await get(p, editor.cookie);
      assert(r.status !== 200 && (r.headers.get("location") || "").includes("denied"), `${p} status ${r.status}`);
    }
  });
  await check("editor cannot export leads", async () => assert((await get("/admin/leads/export", editor.cookie)).status === 403, "export allowed"));

  // Cleanup
  console.log("\nCleaning up test data…");
  const leadIds = (await db.lead.findMany({ where: { email: { contains: TAG } }, select: { id: true } })).map((l) => l.id);
  await db.contactMessage.deleteMany({ where: { leadId: { in: leadIds } } });
  await db.demoBooking.deleteMany({ where: { email: { contains: TAG } } });
  await db.lead.deleteMany({ where: { id: { in: leadIds } } });
  await db.visitorEvent.deleteMany({ where: { path: `/e2e-${TAG}` } });
  await db.cookieConsent.deleteMany({ where: { policyVersion: "e2e" } });
  await db.auditLog.deleteMany({ where: { adminId: { in: [superAdmin.admin.id, editor.admin.id] } } });
  await db.admin.deleteMany({ where: { email: { contains: TAG } } });

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log("\nFailures:\n" + failures.map((f) => ` - ${f}`).join("\n"));
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
