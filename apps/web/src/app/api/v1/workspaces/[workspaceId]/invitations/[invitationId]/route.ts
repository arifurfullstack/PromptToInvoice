import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invitationId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invitationId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "members.manage");

    const inv = await prisma.invitation.findFirst({
      where: { id: invitationId, workspaceId }
    });
    if (!inv) {
      throw new DomainError("NOT_FOUND", "Invitation not found.", 404);
    }

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { status: "REVOKED" }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "team.invitation_revoked",
      objectType: "invitation",
      objectId: inv.id,
      correlationId: requestId
    });

    return NextResponse.json({ revoked: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
