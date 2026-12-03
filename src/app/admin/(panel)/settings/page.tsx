import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SETTINGS_SPEC } from "@/lib/settings-schema";
import { emailConfigured } from "@/lib/email";
import { Card, PageHeader } from "@/components/admin/ui";
import { SettingsGroupForm } from "./SettingsForm";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdminPage("settings:edit");
  const { tab } = await searchParams;
  const s = await getSettings();
  const active = SETTINGS_SPEC.find((g) => g.key === tab) ?? SETTINGS_SPEC[0];
  const timezones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["Asia/Kolkata"];

  const checks = [
    { ok: Boolean(s.contact.phone || s.contact.whatsapp), label: "Phone or WhatsApp number added", tab: "contact" },
    { ok: Boolean(s.contact.email), label: "Public email address added", tab: "contact" },
    { ok: emailConfigured(), label: "Email sending configured (SMTP_HOST in server environment)", tab: "notifications" },
    { ok: Boolean(process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes("localhost")), label: "Public site URL set (NEXT_PUBLIC_SITE_URL)", tab: "seo" },
  ];

  return (
    <>
      <PageHeader title="Settings" description="Business details, contact information, SEO, booking hours, notifications and branding." />
      <div className="mb-6 grid gap-2 sm:grid-cols-2">
        {checks.map((c) => (
          <Link key={c.label} href={`/admin/settings?tab=${c.tab}`} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", c.ok ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-900")}>
            {c.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />} {c.label}
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" aria-label="Settings sections">
          {SETTINGS_SPEC.map((g) => (
            <Link
              key={g.key}
              href={`/admin/settings?tab=${g.key}`}
              className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium", g.key === active.key ? "bg-navy text-white" : "text-gray-700 hover:bg-white")}
            >
              {g.title}
            </Link>
          ))}
        </nav>
        <Card title={active.title}>
          <p className="-mt-1 mb-5 text-sm text-gray-500">{active.description}</p>
          <SettingsGroupForm key={active.key} spec={active} values={s[active.key as keyof typeof s] as Record<string, unknown>} timezones={timezones} />
        </Card>
      </div>
    </>
  );
}
