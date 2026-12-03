import { db } from "@/lib/db";

export async function audit(
  adminId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: Record<string, unknown>,
) {
  try {
    await db.auditLog.create({
      data: { adminId, action, entity, entityId: entityId ?? null, details: (details ?? undefined) as object | undefined },
    });
  } catch (err) {
    console.error("[audit] failed to write audit log", err);
  }
}
