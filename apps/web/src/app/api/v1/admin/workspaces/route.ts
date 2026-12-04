import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireStaffAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    await requireStaffAccess("admin.workspaces.read");
    const workspaces = await prisma.workspace.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        defaultCurrency: true,
        onboardingCompleted: true,
        createdAt: true,
        owner: { select: { name: true, email: true } },
        _count: { select: { memberships: true, businessProfiles: true } },
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { status: true, planVersion: { select: { plan: { select: { name: true, slug: true } } } } }
        }
      }
    });
    return NextResponse.json({ workspaces, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const mutateWorkspaceSchema = z.object({
  workspaceId: z.string().uuid(),
  action: z.enum(["SUSPEND", "REACTIVATE", "GRANT_OVERRIDE"]),
  reason: z.string().trim().min(5, "Audit reason required").max(400),
  featureKey: z.string().trim().max(80).optional(),
  limitValue: z.number().int().min(1).max(10000).optional(),
  expiresInDays: z.number().int().min(1).max(365).optional()
});

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.workspaces.manage");
    const input = await parseJsonBody(request, mutateWorkspaceSchema);

    if (input.action === "SUSPEND") {
      await prisma.workspace.update({ where: { id: input.workspaceId }, data: { status: "SUSPENDED" } });
    } else if (input.action === "REACTIVATE") {
      await prisma.workspace.update({ where: { id: input.workspaceId }, data: { status: "ACTIVE" } });
    } else if (input.action === "GRANT_OVERRIDE" && input.featureKey) {
      const expiresAt = new Date(Date.now() + (input.expiresInDays ?? 30) * 86400000);
      await prisma.entitlementOverride.create({
        data: {
          workspaceId: input.workspaceId,
          featureKey: input.featureKey,
          limitValue: input.limitValue ?? 10,
          isUnlimited: false,
          reason: input.reason,
          grantedById: staffCtx.user.id,
          expiresAt
        }
      });
    }

    await recordAuditLog({
      workspaceId: input.workspaceId,
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: `admin.workspace_${input.action.toLowerCase()}`,
      objectType: "workspace",
      objectId: input.workspaceId,
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ updated: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
