export const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  "dashboard:view",
  "leads:view",
  "leads:edit",
  "leads:delete",
  "leads:export",
  "bookings:view",
  "bookings:edit",
  "courses:edit",
  "content:edit",
  "media:edit",
  "settings:edit",
  "reports:view",
  "users:manage",
  "audit:view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN: [
    "dashboard:view",
    "leads:view",
    "leads:edit",
    "leads:delete",
    "leads:export",
    "bookings:view",
    "bookings:edit",
    "courses:edit",
    "content:edit",
    "media:edit",
    "settings:edit",
    "reports:view",
    "audit:view",
  ],
  // Editors manage website content only - no access to personal data of leads.
  EDITOR: ["dashboard:view", "courses:edit", "content:edit", "media:edit"],
};

export function can(role: string | undefined | null, permission: Permission): boolean {
  if (!role || !(ROLES as readonly string[]).includes(role)) return false;
  return ROLE_PERMISSIONS[role as Role].includes(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  EDITOR: "Content Editor",
};
