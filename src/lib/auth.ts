import "server-only";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/crypto";
import { can, type Permission } from "@/lib/permissions";

/** Secure "__Host-" cookie whenever the site is served over HTTPS (always the case in a real deployment). */
const SECURE_COOKIE = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
export const SESSION_COOKIE = SECURE_COOKIE ? "__Host-aea_session" : "aea_session";
const SESSION_HOURS = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
export const MIN_PASSWORD_LENGTH = 10;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function passwordProblem(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > 128) return "Password is too long.";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return "Password must contain letters and numbers.";
  return null;
}

// A bcrypt hash compared against for unknown emails, so login timing does not reveal which emails exist.
let dummyHash: Promise<string> | null = null;
function getDummyHash() {
  dummyHash ??= bcrypt.hash(randomToken(16), 12);
  return dummyHash;
}

export type LoginResult = { ok: true; mustChangePassword: boolean } | { ok: false; error: string };

export async function login(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const admin = await db.admin.findUnique({ where: { email } });

  if (!admin || !admin.active) {
    await bcrypt.compare(password, await getDummyHash());
    return { ok: false, error: "Invalid email or password." };
  }
  if (admin.lockedUntil && admin.lockedUntil > new Date()) {
    return { ok: false, error: "Too many failed attempts. Please try again in a few minutes." };
  }

  const valid = await verifyPassword(password, admin.passwordHash);
  if (!valid) {
    const failed = admin.failedLogins + 1;
    await db.admin.update({
      where: { id: admin.id },
      data: {
        failedLogins: failed >= MAX_FAILED_LOGINS ? 0 : failed,
        lockedUntil: failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    await db.auditLog.create({ data: { adminId: admin.id, action: "LOGIN_FAILED", entity: "admin", entityId: admin.id } });
    return { ok: false, error: "Invalid email or password." };
  }

  const token = randomToken(32);
  const h = await headers();
  await db.adminSession.create({
    data: {
      id: sha256(token),
      adminId: admin.id,
      userAgent: h.get("user-agent")?.slice(0, 255) ?? null,
      expiresAt: new Date(Date.now() + SESSION_HOURS * 3600_000),
    },
  });
  await db.admin.update({
    where: { id: admin.id },
    data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  await db.auditLog.create({ data: { adminId: admin.id, action: "LOGIN", entity: "admin", entityId: admin.id } });
  // Opportunistic cleanup of expired sessions
  await db.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return { ok: true, mustChangePassword: admin.mustChangePassword };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.adminSession.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type CurrentAdmin = {
  id: string;
  email: string;
  name: string;
  role: string;
  mustChangePassword: boolean;
  sessionId: string;
};

/** Returns the signed-in admin for this request, or null. Cached per request. */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db.adminSession.findUnique({
    where: { id: sha256(token) },
    include: { admin: true },
  });
  if (!session || session.expiresAt < new Date() || !session.admin.active) return null;
  return {
    id: session.admin.id,
    email: session.admin.email,
    name: session.admin.name,
    role: session.admin.roleId,
    mustChangePassword: session.admin.mustChangePassword,
    sessionId: session.id,
  };
});

/** For pages: redirects to login when signed out, and to the dashboard when not permitted. */
export async function requireAdminPage(permission?: Permission): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}

export class AuthError extends Error {}

/** For server actions / API routes: throws when signed out or not permitted. */
export async function requireAdmin(permission?: Permission): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) throw new AuthError("Not signed in");
  if (permission && !can(admin.role, permission)) throw new AuthError("Not permitted");
  return admin;
}
