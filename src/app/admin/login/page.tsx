import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/site/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const s = await getSettings();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy px-4 py-12">
      <div className="mb-8">
        <Logo name={s.business.name} light />
      </div>
      <div className="w-full max-w-sm rounded-2xl bg-white p-7 shadow-xl">
        <h1 className="text-xl font-bold text-gray-900">Admin sign in</h1>
        <p className="mt-1 text-sm text-gray-500">Manage enquiries, demo bookings and website content.</p>
        <LoginForm />
      </div>
      <p className="mt-6 text-xs text-white/50">Authorised staff only. Sign-in activity is logged.</p>
    </div>
  );
}
