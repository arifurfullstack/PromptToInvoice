export type WorkspaceRole = "OWNER" | "ADMIN" | "FINANCE" | "MEMBER" | "VIEWER";

export type WorkspacePermission =
  | "workspace.manage"
  | "billing.manage"
  | "members.manage"
  | "profiles.manage"
  | "clients.read"
  | "clients.write"
  | "catalog.read"
  | "catalog.write"
  | "invoices.draft.write"
  | "ai.generate"
  | "invoices.issue"
  | "invoices.send"
  | "invoices.void"
  | "credit_notes.issue"
  | "payments.record"
  | "payments.reverse"
  | "reports.read"
  | "reports.export"
  | "audit.read";

const ROLE_PERMISSIONS: Record<WorkspaceRole, ReadonlySet<WorkspacePermission>> = {
  OWNER: new Set<WorkspacePermission>([
    "workspace.manage",
    "billing.manage",
    "members.manage",
    "profiles.manage",
    "clients.read",
    "clients.write",
    "catalog.read",
    "catalog.write",
    "invoices.draft.write",
    "ai.generate",
    "invoices.issue",
    "invoices.send",
    "invoices.void",
    "credit_notes.issue",
    "payments.record",
    "payments.reverse",
    "reports.read",
    "reports.export",
    "audit.read"
  ]),
  ADMIN: new Set<WorkspacePermission>([
    "members.manage",
    "profiles.manage",
    "clients.read",
    "clients.write",
    "catalog.read",
    "catalog.write",
    "invoices.draft.write",
    "ai.generate",
    "invoices.issue",
    "invoices.send",
    "invoices.void",
    "credit_notes.issue",
    "payments.record",
    "payments.reverse",
    "reports.read",
    "reports.export",
    "audit.read"
  ]),
  FINANCE: new Set<WorkspacePermission>([
    "profiles.manage",
    "clients.read",
    "clients.write",
    "catalog.read",
    "catalog.write",
    "invoices.draft.write",
    "ai.generate",
    "invoices.issue",
    "invoices.send",
    "invoices.void",
    "credit_notes.issue",
    "payments.record",
    "payments.reverse",
    "reports.read",
    "reports.export"
  ]),
  MEMBER: new Set<WorkspacePermission>([
    "clients.read",
    "clients.write",
    "catalog.read",
    "catalog.write",
    "invoices.draft.write",
    "ai.generate",
    "reports.read"
  ]),
  VIEWER: new Set<WorkspacePermission>(["clients.read", "catalog.read", "reports.read"])
};

export function hasWorkspacePermission(
  role: WorkspaceRole,
  permission: WorkspacePermission
): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
