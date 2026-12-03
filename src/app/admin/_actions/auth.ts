"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentAdmin, hashPassword, login, logout, passwordProblem, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { audit } from "@/lib/audit";
import { guarded, str, type ActionState } from "@/lib/admin-form";

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email", 160);
  const password = typeof fd.get("password") === "string" ? (fd.get("password") as string).slice(0, 200) : "";
  if (!email || !password) return { ok: false, message: "Please enter your email and password." };

  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}`, 10, 15 * 60_000);
  if (!limit.ok) return { ok: false, message: "Too many sign-in attempts. Please wait a few minutes and try again." };

  const result = await login(email, password);
  if (!result.ok) return { ok: false, message: result.error };
  redirect("/admin");
}

export async function logoutAction() {
  const admin = await getCurrentAdmin();
  if (admin) await audit(admin.id, "LOGOUT", "admin", admin.id);
  await logout();
  redirect("/admin/login");
}

export async function changePasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded(null, async (admin): Promise<ActionState> => {
    const current = String(fd.get("currentPassword") ?? "");
    const next = String(fd.get("newPassword") ?? "");
    const confirm = String(fd.get("confirmPassword") ?? "");

    const record = await db.admin.findUniqueOrThrow({ where: { id: admin.id } });
    if (!(await verifyPassword(current, record.passwordHash))) {
      return { ok: false, message: "Your current password is incorrect.", errors: { currentPassword: "Incorrect password." } };
    }
    const problem = passwordProblem(next);
    if (problem) return { ok: false, message: problem, errors: { newPassword: problem } };
    if (next !== confirm) return { ok: false, message: "The new passwords do not match.", errors: { confirmPassword: "Passwords do not match." } };
    if (next === current) return { ok: false, message: "Choose a password different from your current one.", errors: { newPassword: "Must be different." } };

    await db.admin.update({ where: { id: admin.id }, data: { passwordHash: await hashPassword(next), mustChangePassword: false } });
    // Sign out every other session for this account.
    await db.adminSession.deleteMany({ where: { adminId: admin.id, NOT: { id: admin.sessionId } } });
    await audit(admin.id, "PASSWORD_CHANGED", "admin", admin.id);
    redirect("/admin?passwordChanged=1");
  });
}

export async function signOutOtherSessionsAction(_prev: ActionState): Promise<ActionState> {
  return guarded(null, async (admin) => {
    const { count } = await db.adminSession.deleteMany({ where: { adminId: admin.id, NOT: { id: admin.sessionId } } });
    await audit(admin.id, "SESSIONS_REVOKED", "admin", admin.id, { count });
    return { ok: true, message: count ? `Signed out ${count} other session${count === 1 ? "" : "s"}.` : "No other active sessions." };
  });
}
