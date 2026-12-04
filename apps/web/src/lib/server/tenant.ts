import { prisma, Prisma } from "@prompttoinvoice/db";
import { redactValue } from "@prompttoinvoice/config";
import {
  DomainError,
  hasStaffPermission,
  hasWorkspacePermission,
  type StaffPermission,
  type WorkspacePermission,
  type WorkspaceRole
} from "@prompttoinvoice/domain";
import { requireVerifiedAuth, type AuthenticatedContext } from "./session";

export interface WorkspaceAuthContext extends AuthenticatedContext {
  workspace: {
    id: string;
    name: string;
    slug: string;
    status: string;
    defaultCurrency: string;
    timezone: string;
    locale: string;
    ownerUserId: string;
    onboardingCompleted: boolean;
    onboardingStep: number;
  };
  membership: {
    id: string;
    role: WorkspaceRole;
    status: string;
  };
}

export async function requireWorkspaceAccess(
  workspaceId: string,
  permission?: WorkspacePermission
): Promise<WorkspaceAuthContext> {
  const auth = await requireVerifiedAuth();

  // Validate UUID format to avoid leaking DB errors on invalid IDs
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(workspaceId)) {
    throw new DomainError("NOT_FOUND", "Workspace not found.", 404);
  }

  const membership = await prisma.membership.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: auth.user.id
      }
    },
    include: {
      workspace: true
    }
  });

  // Scoped 404 prevents cross-tenant existence probing (TEN-01)
  if (!membership || membership.status !== "ACTIVE" || membership.workspace.status === "ARCHIVED") {
    throw new DomainError("NOT_FOUND", "Workspace not found.", 404);
  }

  if (membership.workspace.status === "SUSPENDED") {
    throw new DomainError("FORBIDDEN", "This workspace is currently suspended.", 403);
  }

  const role = membership.role as WorkspaceRole;
  if (permission && !hasWorkspacePermission(role, permission)) {
    throw new DomainError("FORBIDDEN", "You do not have permission to perform this action.", 403);
  }

  return {
    ...auth,
    workspace: {
      id: membership.workspace.id,
      name: membership.workspace.name,
      slug: membership.workspace.slug,
      status: membership.workspace.status,
      defaultCurrency: membership.workspace.defaultCurrency,
      timezone: membership.workspace.timezone,
      locale: membership.workspace.locale,
      ownerUserId: membership.workspace.ownerUserId,
      onboardingCompleted: membership.workspace.onboardingCompleted,
      onboardingStep: membership.workspace.onboardingStep
    },
    membership: {
      id: membership.id,
      role,
      status: membership.status
    }
  };
}

export async function requireStaffAccess(
  permission: StaffPermission
): Promise<AuthenticatedContext & { staff: NonNullable<AuthenticatedContext["staff"]> }> {
  const auth = await requireVerifiedAuth();
  if (!auth.staff) {
    throw new DomainError("FORBIDDEN", "Platform staff access required.", 403);
  }
  if (!hasStaffPermission(auth.staff.roleKey, permission)) {
    throw new DomainError("FORBIDDEN", "Insufficient platform staff permissions.", 403);
  }
  return { ...auth, staff: auth.staff };
}

export async function assignStarterSubscription(
  tx: Prisma.TransactionClient,
  workspaceId: string
): Promise<void> {
  const starterPlan = await tx.plan.findUnique({
    where: { slug: "starter" },
    include: {
      versions: {
        where: { status: "PUBLISHED" },
        orderBy: { version: "desc" },
        take: 1
      }
    }
  });

  const starterVersion = starterPlan?.versions[0];
  if (!starterVersion) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Starter plan catalog is not initialized.", 503);
  }

  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  await tx.subscription.create({
    data: {
      workspaceId,
      planVersionId: starterVersion.id,
      status: "ACTIVE",
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd
    }
  });
}

export async function getWorkspaceEntitlements(workspaceId: string): Promise<{
  planSlug: string;
  planName: string;
  subscriptionStatus: string;
  seats: { used: number; limit: number | null; isUnlimited: boolean };
  profiles: { used: number; limit: number | null; isUnlimited: boolean };
  invoicesPerMonth: { limit: number | null; isUnlimited: boolean };
  aiGenerationsPerMonth: { limit: number | null; isUnlimited: boolean };
}> {
  const [subscription, overrides, activeMembers, pendingInvites, activeProfiles] = await Promise.all([
    prisma.subscription.findFirst({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      include: {
        planVersion: {
          include: {
            plan: true,
            entitlements: true
          }
        }
      }
    }),
    prisma.entitlementOverride.findMany({
      where: {
        workspaceId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]
      }
    }),
    prisma.membership.count({ where: { workspaceId, status: "ACTIVE" } }),
    prisma.invitation.count({
      where: { workspaceId, status: "PENDING", expiresAt: { gt: new Date() } }
    }),
    prisma.businessProfile.count({ where: { workspaceId, status: "ACTIVE" } })
  ]);

  const resolveLimit = (featureKey: string, fallbackLimit: number | null) => {
    const override = overrides.find((o) => o.featureKey === featureKey);
    if (override) {
      return { limit: override.limitValue, isUnlimited: override.isUnlimited };
    }
    const ent = subscription?.planVersion.entitlements.find((e) => e.featureKey === featureKey);
    if (ent) {
      return { limit: ent.limitValue, isUnlimited: ent.isUnlimited };
    }
    return { limit: fallbackLimit, isUnlimited: false };
  };

  const seatsEnt = resolveLimit("team.seats_max", 1);
  const profilesEnt = resolveLimit("business_profiles.max", 1);
  const invoicesEnt = resolveLimit("invoices.issued_per_month", 5);
  const aiEnt = resolveLimit("ai.generations_per_month", 10);

  return {
    planSlug: subscription?.planVersion.plan.slug ?? "starter",
    planName: subscription?.planVersion.plan.name ?? "Starter",
    subscriptionStatus: subscription?.status ?? "ACTIVE",
    seats: { used: activeMembers + pendingInvites, ...seatsEnt },
    profiles: { used: activeProfiles, ...profilesEnt },
    invoicesPerMonth: invoicesEnt,
    aiGenerationsPerMonth: aiEnt
  };
}

export async function recordAuditLog(params: {
  workspaceId?: string | null;
  actorUserId?: string | null;
  actorType?: "USER" | "STAFF" | "SYSTEM";
  action: string;
  objectType: string;
  objectId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  correlationId?: string | null;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      workspaceId: params.workspaceId ?? null,
      actorUserId: params.actorUserId ?? null,
      actorType: params.actorType ?? "USER",
      action: params.action,
      objectType: params.objectType,
      objectId: params.objectId ?? null,
      beforeRedacted: params.before ? (redactValue(params.before) as Prisma.InputJsonValue) : Prisma.JsonNull,
      afterRedacted: params.after ? (redactValue(params.after) as Prisma.InputJsonValue) : Prisma.JsonNull,
      reason: params.reason ?? null,
      correlationId: params.correlationId ?? null
    }
  });
}

export function slugifyWorkspaceName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "workspace";
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}
