import { requireAdminPage } from "@/lib/auth";
import { can, ROLE_LABELS, type Permission, type Role } from "@/lib/permissions";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Sidebar, type NavItem } from "@/components/admin/Sidebar";
import { logoutAction } from "../_actions/auth";
import { ForcePasswordChange } from "./account/ForcePasswordChange";

const NAV: (Omit<NavItem, "badge"> & { permission: Permission })[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", group: "Overview", permission: "dashboard:view" },
  { href: "/admin/leads", label: "Leads", icon: "leads", group: "CRM", permission: "leads:view" },
  { href: "/admin/bookings", label: "Demo Bookings", icon: "bookings", group: "CRM", permission: "bookings:view" },
  { href: "/admin/messages", label: "Messages", icon: "messages", group: "CRM", permission: "leads:view" },
  { href: "/admin/reports", label: "Reports", icon: "reports", group: "Insights", permission: "reports:view" },
  { href: "/admin/analytics", label: "Visitor Analytics", icon: "analytics", group: "Insights", permission: "reports:view" },
  { href: "/admin/courses", label: "Programs", icon: "courses", group: "Website", permission: "courses:edit" },
  { href: "/admin/content", label: "Page Content", icon: "content", group: "Website", permission: "content:edit" },
  { href: "/admin/testimonials", label: "Testimonials", icon: "testimonials", group: "Website", permission: "content:edit" },
  { href: "/admin/faqs", label: "FAQs", icon: "faqs", group: "Website", permission: "content:edit" },
  { href: "/admin/gallery", label: "Gallery", icon: "gallery", group: "Website", permission: "media:edit" },
  { href: "/admin/media", label: "Media Library", icon: "media", group: "Website", permission: "media:edit" },
  { href: "/admin/settings", label: "Settings", icon: "settings", group: "System", permission: "settings:edit" },
  { href: "/admin/users", label: "Users", icon: "users", group: "System", permission: "users:manage" },
  { href: "/admin/audit", label: "Activity Log", icon: "audit", group: "System", permission: "audit:view" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  const settings = await getSettings();

  if (admin.mustChangePassword) {
    return <ForcePasswordChange name={admin.name} />;
  }

  const canLeads = can(admin.role, "leads:view");
  const canBookings = can(admin.role, "bookings:view");
  const [newLeads, pendingBookings, unread] = await Promise.all([
    canLeads ? db.lead.count({ where: { status: "NEW", deletedAt: null } }) : 0,
    canBookings ? db.demoBooking.count({ where: { status: "PENDING", startsAt: { gte: new Date() } } }) : 0,
    canLeads ? db.contactMessage.count({ where: { readAt: null } }) : 0,
  ]);
  const badges: Record<string, number> = { "/admin/leads": newLeads, "/admin/bookings": pendingBookings, "/admin/messages": unread };

  const items: NavItem[] = NAV.filter((n) => can(admin.role, n.permission)).map(({ permission: _p, ...n }) => ({ ...n, badge: badges[n.href] || undefined }));

  return (
    <div className="min-h-screen">
      <Sidebar
        items={items}
        admin={{ name: admin.name, email: admin.email, roleLabel: ROLE_LABELS[admin.role as Role] ?? admin.role }}
        businessName={settings.business.name}
        logoutAction={logoutAction}
      />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
