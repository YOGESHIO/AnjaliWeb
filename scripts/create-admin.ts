/**
 * Creates an admin account, or resets the password of an existing one.
 *
 *   npm run admin:create -- --email anjali@example.com --name "Anjali" --role SUPER_ADMIN
 *   npm run admin:create -- --email anjali@example.com --reset        (new temporary password)
 *
 * Roles: SUPER_ADMIN | ADMIN | EDITOR. Without --password a strong temporary password is
 * generated and printed once; the user must change it at first sign-in.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"];

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Pass a valid --email");
  const role = (arg("role") || "SUPER_ADMIN").toUpperCase();
  if (!ROLES.includes(role)) throw new Error(`--role must be one of ${ROLES.join(", ")}`);
  const given = arg("password");
  if (given && (given.length < 10 || !/[A-Za-z]/.test(given) || !/\d/.test(given))) throw new Error("Password must be 10+ characters with letters and numbers.");
  const password = given || `${randomBytes(9).toString("base64url")}7k`;

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    for (const r of ROLES) await db.adminRole.upsert({ where: { id: r }, create: { id: r, name: r.replace("_", " ") }, update: {} });
    const existing = await db.admin.findUnique({ where: { email } });
    const passwordHash = await bcrypt.hash(password, 12);
    if (existing) {
      if (!flag("reset")) throw new Error(`${email} already exists. Add --reset to set a new password.`);
      await db.admin.update({ where: { id: existing.id }, data: { passwordHash, mustChangePassword: true, failedLogins: 0, lockedUntil: null, active: true } });
      await db.adminSession.deleteMany({ where: { adminId: existing.id } });
      await db.auditLog.create({ data: { action: "PASSWORD_RESET_CLI", entity: "admin", entityId: existing.id } });
      console.log(`Password reset for ${email}.`);
    } else {
      const created = await db.admin.create({ data: { email, name: arg("name") || email.split("@")[0], roleId: role, passwordHash, mustChangePassword: true } });
      await db.auditLog.create({ data: { action: "CREATE_CLI", entity: "admin", entityId: created.id, details: { role } } });
      console.log(`Created ${role} account for ${email}.`);
    }
    if (!given) console.log(`Temporary password (shown once): ${password}`);
    console.log("The password must be changed at first sign-in: /admin/login");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
