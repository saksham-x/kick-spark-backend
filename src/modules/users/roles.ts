/**
 * Role-based access control.
 *
 * Only the `admin` role exists today. To add a role (e.g. `editor`), add it to
 * ROLES, give it a permission list below and guard routes with
 * `requirePermission(...)` instead of (or in addition to) `authorize(...)`.
 */
export const ROLES = ['admin'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = ['content:manage', 'enquiries:manage', 'media:manage', 'settings:manage'] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
