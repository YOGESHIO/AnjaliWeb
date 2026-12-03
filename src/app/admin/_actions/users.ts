"use server";

import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { hashPassword, passwordProblem } from "@/lib/auth";
import { ROLES, type Role } from "@/lib/permissions";
import { FormError, bool, guarded, refreshAll, required, str, type ActionState } from "@/lib/admin-form";

function tempPassword() {
  return `${randomBytes(9).toString("base64url")}7k`;
}

async function assertSuperAdminRemains(excludingId: string) {
  const others = await db.admin.count({ where: { roleId: "SUPER_ADMIN", active: true, NOT: { id: excludingId } } });
  if (others === 0) throw new FormError("At least one active Super Admin is required.");
}

export async function createAdminAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users:manage", async (admin) => {
    const email = required(str(fd, "email", 160).toLowerCase(), "email", "Email");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new FormError("Enter a valid email.", { email: "Invalid email." });
    const name = required(str(fd, "name", 120), "name", "Name");
    const role = str(fd, "role", 20) as Role;
    if (!ROLES.includes(role)) throw new FormError("Choose a role.", { role: "Choose a role." });
    if (await db.admin.findUnique({ where: { email } })) throw new FormError("An account with this email already exists.", { email: "Already exists." });

    const provided = String(fd.get("password") ?? "");
    const password = provided || tempPassword();
    if (provided) {
      const problem = passwordProblem(provided);
      if (problem) throw new FormError(problem, { password: problem });
    }
    const created = await db.admin.create({
      data: { email, name, roleId: role, passwordHash: await hashPassword(password), mustChangePassword: true },
    });
    await audit(admin.id, "CREATE", "admin", created.id, { email, role });
    refreshAll();
    return {
      ok: true,
      message: provided
        ? `Account created for ${email}. They will be asked to change the password at first sign-in.`
        : `Account created for ${email}.\nTemporary password (shown once): ${password}\nShare it securely. They must change it at first sign-in.`,
    };
  });
}

export async function updateAdminAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users:manage", async (admin) => {
    const id = str(fd, "id", 40);
    const role = str(fd, "role", 20) as Role;
    if (!ROLES.includes(role)) throw new FormError("Choose a role.");
    const active = bool(fd, "active");
    const name = required(str(fd, "name", 120), "name", "Name");
    const target = await db.admin.findUniqueOrThrow({ where: { id } });

    if (id === admin.id && (role !== target.roleId || !active)) throw new FormError("You cannot change your own role or deactivate yourself.");
    if (target.roleId === "SUPER_ADMIN" && (role !== "SUPER_ADMIN" || !active)) await assertSuperAdminRemains(id);

    await db.admin.update({ where: { id }, data: { name, roleId: role, active } });
    if (!active) await db.adminSession.deleteMany({ where: { adminId: id } });
    await audit(admin.id, "UPDATE", "admin", id, { role, active });
    refreshAll();
    return { ok: true, message: "Account updated." };
  });
}

export async function resetAdminPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users:manage", async (admin) => {
    const id = str(fd, "id", 40);
    if (id === admin.id) throw new FormError("Use My account to change your own password.");
    const password = tempPassword();
    const target = await db.admin.update({
      where: { id },
      data: { passwordHash: await hashPassword(password), mustChangePassword: true, failedLogins: 0, lockedUntil: null },
    });
    await db.adminSession.deleteMany({ where: { adminId: id } });
    await audit(admin.id, "PASSWORD_RESET", "admin", id);
    return { ok: true, message: `New temporary password for ${target.email} (shown once): ${password}` };
  });
}

export async function deleteAdminAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("users:manage", async (admin) => {
    const id = str(fd, "id", 40);
    if (id === admin.id) throw new FormError("You cannot delete your own account.");
    const target = await db.admin.findUniqueOrThrow({ where: { id } });
    if (target.roleId === "SUPER_ADMIN") await assertSuperAdminRemains(id);
    await db.admin.delete({ where: { id } });
    await audit(admin.id, "DELETE", "admin", id, { email: target.email });
    refreshAll();
    return { ok: true, message: `Deleted ${target.email}. Their notes and history are kept.` };
  });
}
