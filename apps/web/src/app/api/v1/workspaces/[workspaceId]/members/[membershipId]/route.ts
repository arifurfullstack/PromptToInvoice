import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  canManageWorkspaceRole,
  DomainError,
  updateMemberRoleSchema,
  type WorkspaceRole
} from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; membershipId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, membershipId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "members.manage");
    const input = await parseJsonBody(request, updateMemberRoleSchema);

    const target = await prisma.membership.findFirst({
      where: { id: membershipId, workspaceId }
    });
    if (!target) {
      throw new DomainError("NOT_FOUND", "Team member not found.", 404);
    }

    if (target.role === "OWNER") {
      throw new DomainError("FORBIDDEN", "Cannot demote the workspace owner. Transfer ownership instead.", 403);
    }

    if (
      !canManageWorkspaceRole(ctx.membership.role, target.role as WorkspaceRole) ||
      !canManageWorkspaceRole(ctx.membership.role, input.role)
    ) {
      throw new DomainError("FORBIDDEN", "Insufficient role authority for this role change.", 403);
    }

    const updated = await prisma.membership.update({
      where: { id: target.id },
      data: { role: input.role }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "team.member_role_updated",
      objectType: "membership",
      objectId: target.id,
      before: { role: target.role },
      after: { role: updated.role },
      correlationId: requestId
    });

    return NextResponse.json({ membership: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; membershipId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, membershipId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "members.manage");

    const target = await prisma.membership.findFirst({
      where: { id: membershipId, workspaceId }
    });
    if (!target) {
      throw new DomainError("NOT_FOUND", "Team member not found.", 404);
    }

    if (target.role === "OWNER") {
      throw new DomainError("FORBIDDEN", "Cannot remove the last workspace owner.", 403);
    }

    if (!canManageWorkspaceRole(ctx.membership.role, target.role as WorkspaceRole)) {
      throw new DomainError("FORBIDDEN", "Insufficient role authority to remove this member.", 403);
    }

    await prisma.membership.update({
      where: { id: target.id },
      data: { status: "REVOKED" }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "team.member_removed",
      objectType: "membership",
      objectId: target.id,
      before: { role: target.role, status: target.status },
      after: { status: "REVOKED" },
      correlationId: requestId
    });

    return NextResponse.json({ removed: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
