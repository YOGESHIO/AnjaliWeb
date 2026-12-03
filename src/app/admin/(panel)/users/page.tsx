import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABELS, ROLES } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/dates";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { CreateAdminForm, EditAdminForm } from "./UserForms";

export const metadata: Metadata = { title: "Users" };

const ROLE_HELP: Record<string, string> = {
  SUPER_ADMIN: "Everything, including managing admin users.",
  ADMIN: "Leads, bookings, reports, content and settings.",
  EDITOR: "Website content, programs and media only – no access to lead personal data.",
};

export default async function UsersPage() {
  const me = await requireAdminPage("users:manage");
  const [admins, s] = await Promise.all([db.admin.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] }), getSettings()]);
  const roles = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));
  return (
    <>
      <PageHeader title="Users" description="People who can sign in to this dashboard." />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          {admins.map((a) => (
            <Card
              key={a.id}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {a.email} {a.id === me.id && <Badge tone="blue">You</Badge>} {!a.active && <Badge tone="red">Inactive</Badge>}
                  {a.mustChangePassword && <Badge tone="amber">Temporary password</Badge>}
                </span>
              }
              actions={<Link href={`/admin/audit?admin=${a.id}`} className="text-xs text-royal hover:underline">Activity</Link>}
            >
              <EditAdminForm admin={{ id: a.id, name: a.name, roleId: a.roleId, active: a.active }} roles={roles} isSelf={a.id === me.id} />
              <p className="mt-3 text-xs text-gray-500">
                Last sign-in: {a.lastLoginAt ? formatDateTime(a.lastLoginAt, s.booking.timezone) : "never"}
                {a.lockedUntil && a.lockedUntil > new Date() ? " · temporarily locked after failed sign-ins" : ""}
              </p>
            </Card>
          ))}
        </div>
        <div className="space-y-6">
          <Card title="Add user">
            <CreateAdminForm roles={roles} />
          </Card>
          <Card title="Roles">
            <ul className="space-y-3 text-sm">
              {ROLES.map((r) => (
                <li key={r}>
                  <p className="font-semibold">{ROLE_LABELS[r]}</p>
                  <p className="text-gray-500">{ROLE_HELP[r]}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
