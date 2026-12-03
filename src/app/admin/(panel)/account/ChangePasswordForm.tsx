"use client";

import { ActionForm } from "@/components/admin/ActionForm";
import { AField } from "@/components/admin/Fields";
import { changePasswordAction } from "../../_actions/auth";

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePasswordAction} submitLabel="Update password" className="space-y-4">
      <AField name="currentPassword" label="Current password" type="password" required />
      <AField name="newPassword" label="New password" type="password" required help="At least 10 characters, including letters and numbers." />
      <AField name="confirmPassword" label="Confirm new password" type="password" required />
    </ActionForm>
  );
}
