import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABELS, type Role } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { formatInZone } from "@/lib/notify";
import { Card, DefinitionList, PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/ActionForm";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { signOutOtherSessionsAction } from "../../_actions/auth";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const admin = await requireAdminPage();
  const [record, sessions, s] = await Promise.all([
    db.admin.findUniqueOrThrow({ where: { id: admin.id } }),
    db.adminSession.count({ where: { adminId: admin.id, expiresAt: { gt: new Date() } } }),
    getSettings(),
  ]);
  const tz = s.booking.timezone;
  return (
    <>
      <PageHeader title="My account" description="Your profile and security settings." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profile">
          <DefinitionList
            rows={[
              ["Name", record.name],
              ["Email", record.email],
              ["Role", ROLE_LABELS[record.roleId as Role] ?? record.roleId],
              ["Last sign-in", record.lastLoginAt ? formatInZone(record.lastLoginAt, tz) : "—"],
              ["Active sessions", String(sessions)],
            ]}
          />
          <div className="mt-5 border-t border-gray-100 pt-4">
            <ActionButton action={signOutOtherSessionsAction}>Sign out other devices</ActionButton>
          </div>
        </Card>
        <Card title="Change password">
          <ChangePasswordForm />
        </Card>
      </div>
    </>
  );
}
