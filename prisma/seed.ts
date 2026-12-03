/**
 * Idempotent seed: creates roles, the first super admin (only if no admin exists),
 * default settings, programs, FAQs, gallery categories and labelled sample testimonials.
 * Existing records are never overwritten, so it is safe to run again.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { COURSES, GALLERY_CATEGORIES, GENERAL_FAQS, SAMPLE_TESTIMONIALS } from "./seed-data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  // Roles
  const roles = [
    { id: "SUPER_ADMIN", name: "Super Admin", description: "Full access including user management" },
    { id: "ADMIN", name: "Admin", description: "Manage leads, bookings, content, settings and reports" },
    { id: "EDITOR", name: "Content Editor", description: "Manage website content, programs and media only" },
  ];
  for (const r of roles) await db.adminRole.upsert({ where: { id: r.id }, create: r, update: { name: r.name, description: r.description } });

  // First admin
  if ((await db.admin.count()) === 0) {
    const email = (process.env.SEED_ADMIN_EMAIL || "admin@example.com").toLowerCase();
    const generated = !process.env.SEED_ADMIN_PASSWORD;
    const password = process.env.SEED_ADMIN_PASSWORD || `${randomBytes(9).toString("base64url")}9a`;
    await db.admin.create({
      data: {
        email,
        name: process.env.SEED_ADMIN_NAME || "Site Administrator",
        passwordHash: await bcrypt.hash(password, 12),
        roleId: "SUPER_ADMIN",
        mustChangePassword: true,
      },
    });
    console.log(`\nCreated super admin: ${email}`);
    if (generated) console.log(`Generated password (shown once): ${password}`);
    console.log("You will be asked to change the password at first login.\n");
  }

  // Programs
  for (const [i, c] of COURSES.entries()) {
    const { faqs, ...course } = c;
    const exists = await db.course.findUnique({ where: { slug: c.slug } });
    if (exists) continue;
    const created = await db.course.create({
      data: { ...course, topics: course.topics, benefits: course.benefits ?? undefined, transformation: course.transformation ?? undefined, sortOrder: i },
    });
    for (const [j, f] of faqs.entries()) {
      await db.faq.create({ data: { ...f, category: "program", courseId: created.id, sortOrder: j } });
    }
  }

  if ((await db.faq.count({ where: { courseId: null } })) === 0) {
    for (const [i, f] of GENERAL_FAQS.entries()) await db.faq.create({ data: { ...f, sortOrder: i } });
  }

  for (const [i, g] of GALLERY_CATEGORIES.entries()) {
    await db.galleryCategory.upsert({ where: { slug: g.slug }, create: { ...g, sortOrder: i }, update: {} });
  }

  if ((await db.testimonial.count()) === 0) {
    for (const [i, t] of SAMPLE_TESTIMONIALS.entries()) await db.testimonial.create({ data: { ...t, isSample: true, sortOrder: i } });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
