"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ExternalLink,
  FileText,
  HelpCircle,
  Images,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  MessageSquareQuote,
  Mail,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  FolderOpen,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  leads: Users,
  bookings: CalendarCheck,
  messages: Mail,
  reports: BarChart3,
  analytics: LineChart,
  courses: BookOpen,
  content: FileText,
  testimonials: MessageSquareQuote,
  faqs: HelpCircle,
  gallery: Images,
  media: FolderOpen,
  settings: Settings,
  users: UserCog,
  audit: ShieldCheck,
};

export type NavItem = { href: string; label: string; icon: string; badge?: number; group: string };

export function Sidebar({
  items,
  admin,
  businessName,
  logoutAction,
}: {
  items: NavItem[];
  admin: { name: string; email: string; roleLabel: string };
  businessName: string;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const groups = [...new Set(items.map((i) => i.group))];

  const nav = (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin">
      {groups.map((g) => (
        <div key={g}>
          <p className="px-3 pb-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-white/40">{g}</p>
          <ul className="space-y-0.5">
            {items
              .filter((i) => i.group === g)
              .map((item) => {
                const Icon = ICONS[item.icon] ?? FileText;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white",
                      )}
                    >
                      <Icon className={cn("h-4 w-4", active ? "text-gold" : "text-white/50")} />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-bold text-navy-900">{item.badge}</span> : null}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-white/10 p-3">
      <Link href="/admin/account" className="block rounded-lg px-3 py-2 hover:bg-white/6">
        <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
        <p className="truncate text-xs text-white/50">
          {admin.roleLabel} · {admin.email}
        </p>
      </Link>
      <div className="mt-1 flex gap-1">
        <a href="/" target="_blank" rel="noopener" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs text-white/70 hover:bg-white/6 hover:text-white">
          <ExternalLink className="h-3.5 w-3.5" /> View site
        </a>
        <form action={logoutAction} className="flex-1">
          <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs text-white/70 hover:bg-white/6 hover:text-white">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-2.5 px-5 py-4">
      <svg viewBox="0 0 40 40" className="h-8 w-8 shrink-0" aria-hidden>
        <rect width="40" height="40" rx="10" fill="#FAFAF7" />
        <path d="M20 8.5 10.6 32h4.8l1.9-5.3h5.4l1.9 5.3h4.8L20 8.5Zm-1.4 14.6L20 19l1.4 4.1h-2.8Z" fill="#C9A45C" />
      </svg>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-white">{businessName}</span>
        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold-300">Admin</span>
      </span>
    </Link>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-navy px-2 lg:hidden">
        {brand}
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg p-2.5 text-white" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy">
            <div className="flex items-center justify-between pr-2">
              {brand}
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2.5 text-white" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-navy lg:flex">
        {brand}
        {nav}
        {footer}
      </aside>
    </>
  );
}
