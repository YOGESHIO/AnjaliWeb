"use client";

import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { loginAction } from "../_actions/auth";
import { StatusBanner } from "@/components/admin/ActionForm";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <StatusBanner state={state} />
      <div>
        <label htmlFor="email" className="admin-label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="admin-input" autoFocus />
      </div>
      <div>
        <label htmlFor="password" className="admin-label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="admin-input" />
      </div>
      <button type="submit" disabled={pending} className="admin-btn admin-btn-primary w-full !py-2.5">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} Sign in
      </button>
    </form>
  );
}
