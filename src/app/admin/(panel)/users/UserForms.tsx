"use client";

import { ActionButton, ActionForm } from "@/components/admin/ActionForm";
import { ACheckbox, AField, ASelect } from "@/components/admin/Fields";
import { createAdminAction, deleteAdminAction, resetAdminPasswordAction, updateAdminAction } from "../../_actions/users";

type Opt = { value: string; label: string };

export function CreateAdminForm({ roles }: { roles: Opt[] }) {
  return (
    <ActionForm action={createAdminAction} submitLabel="Create account" resetOnSuccess className="space-y-3">
      <AField name="name" label="Name" required />
      <AField name="email" label="Email" type="email" required />
      <ASelect name="role" label="Role" options={roles} defaultValue="EDITOR" />
      <AField name="password" label="Initial password (optional)" type="password" help="Leave empty to generate a temporary password." />
    </ActionForm>
  );
}

export function EditAdminForm({ admin, roles, isSelf }: { admin: { id: string; name: string; roleId: string; active: boolean }; roles: Opt[]; isSelf: boolean }) {
  return (
    <div className="space-y-3">
      <ActionForm action={updateAdminAction} inlineStatus submitLabel="Save" className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
        <input type="hidden" name="id" value={admin.id} />
        <AField name="name" label="Name" defaultValue={admin.name} />
        <ASelect name="role" label="Role" options={roles} defaultValue={admin.roleId} />
        <div className="pb-2">{isSelf ? <input type="hidden" name="active" value="on" /> : <ACheckbox name="active" label="Active" defaultChecked={admin.active} />}</div>
      </ActionForm>
      {!isSelf && (
        <div className="flex flex-wrap gap-2">
          <ActionButton action={resetAdminPasswordAction} values={{ id: admin.id }} confirm="Generate a new temporary password and sign this user out?">Reset password</ActionButton>
          <ActionButton action={deleteAdminAction} values={{ id: admin.id }} variant="danger" confirm="Delete this admin account?">Delete account</ActionButton>
        </div>
      )}
    </div>
  );
}
