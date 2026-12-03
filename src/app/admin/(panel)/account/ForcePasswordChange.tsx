import { KeyRound } from "lucide-react";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { logoutAction } from "../../_actions/auth";

/** Shown instead of the dashboard until a temporary password has been replaced. */
export function ForcePasswordChange({ name }: { name: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold-700">
          <KeyRound className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-gray-900">Welcome, {name}</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">For security, please replace your temporary password before continuing.</p>
        <ChangePasswordForm />
        <form action={logoutAction} className="mt-4 border-t border-gray-100 pt-4">
          <button className="text-sm text-gray-500 hover:text-gray-800">Sign out</button>
        </form>
      </div>
    </div>
  );
}
