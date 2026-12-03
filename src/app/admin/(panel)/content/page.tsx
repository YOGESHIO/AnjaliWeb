import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, HelpCircle, Images, MessageSquareQuote, Settings } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { CONTENT_BLOCKS } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/dates";
import { Badge, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Page content" };

export default async function ContentPage() {
  const admin = await requireAdminPage("content:edit");
  const [rows, s] = await Promise.all([db.contentBlock.findMany({ select: { key: true, updatedAt: true } }), getSettings()]);
  const updated = new Map(rows.map((r) => [r.key, r.updatedAt]));
  const blocks = Object.values(CONTENT_BLOCKS);

  const more = [
    { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote, show: true },
    { href: "/admin/faqs", label: "FAQs", icon: HelpCircle, show: true },
    { href: "/admin/gallery", label: "Gallery", icon: Images, show: can(admin.role, "media:edit") },
    { href: "/admin/settings", label: "Contact details, SEO & branding", icon: Settings, show: can(admin.role, "settings:edit") },
  ].filter((m) => m.show);

  return (
    <>
      <PageHeader title="Page content" description="Edit the text, images and videos on the homepage and About page. Program pages are edited under Programs." />
      <ul className="admin-card divide-y divide-gray-100">
        {blocks.map((b) => {
          const u = updated.get(b.key);
          return (
            <li key={b.key}>
              <Link href={`/admin/content/${encodeURIComponent(b.key)}`} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{b.title}</p>
                  <p className="truncate text-sm text-gray-500">{b.description}</p>
                </div>
                {u ? <span className="hidden text-xs text-gray-500 sm:block">Edited {formatDateTime(u, s.booking.timezone)}</span> : <Badge>Default text</Badge>}
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
            </li>
          );
        })}
      </ul>
      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-wide text-gray-500">More content</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {more.map((m) => (
          <Link key={m.href} href={m.href} className="admin-card flex items-center gap-3 p-4 hover:shadow-sm">
            <m.icon className="h-5 w-5 text-gold-700" /> <span className="font-medium">{m.label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
