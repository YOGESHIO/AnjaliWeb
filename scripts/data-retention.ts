/**
 * Data retention job (run daily, e.g. with cron or a scheduled task):
 *   npm run retention:run            apply
 *   npm run retention:run -- --dry   report only
 *
 * - Leads in the trash for more than 30 days are erased permanently (with notes, history,
 *   contact messages and demo bookings).
 * - Leads with no activity for longer than Settings › Privacy › lead retention are erased,
 *   except converted clients.
 * - Visitor events and cookie-consent records older than the analytics retention are deleted.
 * - Expired admin sessions are removed; audit logs are kept for 24 months.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const DAY = 86400_000;
const dry = process.argv.includes("--dry");

async function main() {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const privacy = (await db.websiteSetting.findUnique({ where: { key: "privacy" } }))?.value as Record<string, unknown> | undefined;
    const leadMonths = Math.max(6, Number(privacy?.leadRetentionMonths) || 24);
    const eventMonths = Math.max(1, Number(privacy?.eventRetentionMonths) || 14);
    const now = Date.now();

    const trashCutoff = new Date(now - 30 * DAY);
    const inactiveCutoff = new Date(now - leadMonths * 30.44 * DAY);
    const eventCutoff = new Date(now - eventMonths * 30.44 * DAY);
    const auditCutoff = new Date(now - 24 * 30.44 * DAY);

    const leadIds = (
      await db.lead.findMany({
        where: {
          OR: [
            { deletedAt: { lt: trashCutoff } },
            { status: { not: "CONVERTED" }, lastSubmittedAt: { lt: inactiveCutoff }, updatedAt: { lt: inactiveCutoff } },
          ],
        },
        select: { id: true },
      })
    ).map((l) => l.id);

    const counts = {
      leads: leadIds.length,
      events: await db.visitorEvent.count({ where: { createdAt: { lt: eventCutoff } } }),
      consents: await db.cookieConsent.count({ where: { createdAt: { lt: eventCutoff } } }),
      sessions: await db.adminSession.count({ where: { expiresAt: { lt: new Date() } } }),
      audit: await db.auditLog.count({ where: { createdAt: { lt: auditCutoff } } }),
    };
    console.log(`${dry ? "[dry run] would remove" : "Removing"}:`, counts);
    if (dry) return;

    for (let i = 0; i < leadIds.length; i += 500) {
      const ids = leadIds.slice(i, i + 500);
      await db.$transaction([
        db.contactMessage.deleteMany({ where: { leadId: { in: ids } } }),
        db.demoBooking.deleteMany({ where: { leadId: { in: ids } } }),
        db.lead.deleteMany({ where: { id: { in: ids } } }),
      ]);
    }
    await db.demoBooking.deleteMany({ where: { leadId: null, createdAt: { lt: inactiveCutoff } } });
    await db.visitorEvent.deleteMany({ where: { createdAt: { lt: eventCutoff } } });
    await db.cookieConsent.deleteMany({ where: { createdAt: { lt: eventCutoff } } });
    await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await db.auditLog.deleteMany({ where: { createdAt: { lt: auditCutoff } } });
    await db.auditLog.create({ data: { action: "RETENTION_RUN", entity: "system", details: counts } });
    console.log("Retention run complete.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
