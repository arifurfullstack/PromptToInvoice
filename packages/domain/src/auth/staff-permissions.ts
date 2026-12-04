import type { WorkspaceRole } from "./permissions.js";

export type StaffRoleKey =
  | "SUPER_ADMIN"
  | "BILLING_ADMIN"
  | "SUPPORT"
  | "SALES_ADMIN"
  | "SECURITY_OPS"
  | "AUDITOR";

export type StaffPermission =
  | "admin.overview.read"
  | "admin.users.read"
  | "admin.users.manage"
  | "admin.workspaces.read"
  | "admin.workspaces.manage"
  | "admin.plans.manage"
  | "admin.billing.read"
  | "admin.billing.manage"
  | "admin.sales.read"
  | "admin.sales.manage"
  | "admin.support.read"
  | "admin.support.manage"
  | "admin.customer_success.read"
  | "admin.audit.read"
  | "admin.staff.manage"
  | "admin.security.manage";

const STAFF_PERMISSIONS: Record<StaffRoleKey, ReadonlySet<StaffPermission>> = {
  SUPER_ADMIN: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.users.read",
    "admin.users.manage",
    "admin.workspaces.read",
    "admin.workspaces.manage",
    "admin.plans.manage",
    "admin.billing.read",
    "admin.billing.manage",
    "admin.sales.read",
    "admin.sales.manage",
    "admin.support.read",
    "admin.support.manage",
    "admin.customer_success.read",
    "admin.audit.read",
    "admin.staff.manage",
    "admin.security.manage"
  ]),
  BILLING_ADMIN: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.workspaces.read",
    "admin.plans.manage",
    "admin.billing.read",
    "admin.billing.manage",
    "admin.audit.read"
  ]),
  SUPPORT: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.users.read",
    "admin.workspaces.read",
    "admin.support.read",
    "admin.support.manage",
    "admin.customer_success.read"
  ]),
  SALES_ADMIN: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.workspaces.read",
    "admin.sales.read",
    "admin.sales.manage",
    "admin.customer_success.read"
  ]),
  SECURITY_OPS: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.users.read",
    "admin.users.manage",
    "admin.workspaces.read",
    "admin.audit.read",
    "admin.security.manage"
  ]),
  AUDITOR: new Set<StaffPermission>([
    "admin.overview.read",
    "admin.users.read",
    "admin.workspaces.read",
    "admin.billing.read",
    "admin.audit.read"
  ])
};

export function hasStaffPermission(role: StaffRoleKey, permission: StaffPermission): boolean {
  return STAFF_PERMISSIONS[role].has(permission);
}

const ROLE_RANK: Record<WorkspaceRole, number> = {
  OWNER: 5,
  ADMIN: 4,
  FINANCE: 3,
  MEMBER: 2,
  VIEWER: 1
};

export function canManageWorkspaceRole(actorRole: WorkspaceRole, targetRole: WorkspaceRole): boolean {
  if (actorRole === "OWNER") return targetRole !== "OWNER";
  if (actorRole === "ADMIN") return ROLE_RANK[targetRole] < ROLE_RANK.ADMIN;
  return false;
}
