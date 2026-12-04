import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { updateWorkspaceSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import {
  getWorkspaceEntitlements,
  recordAuditLog,
  requireWorkspaceAccess
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId);
    const [entitlements, profiles] = await Promise.all([
      getWorkspaceEntitlements(workspaceId),
      prisma.businessProfile.findMany({
        where: { workspaceId, status: "ACTIVE" },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
      })
    ]);

    return NextResponse.json(
      {
        workspace: ctx.workspace,
        role: ctx.membership.role,
        entitlements,
        profiles,
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "workspace.manage");
    const input = await parseJsonBody(request, updateWorkspaceSchema);

    const updated = await prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.defaultCurrency ? { defaultCurrency: input.defaultCurrency } : {}),
        ...(input.timezone ? { timezone: input.timezone } : {}),
        ...(input.locale ? { locale: input.locale } : {})
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "workspace.updated",
      objectType: "workspace",
      objectId: workspaceId,
      before: { name: ctx.workspace.name, defaultCurrency: ctx.workspace.defaultCurrency },
      after: { name: updated.name, defaultCurrency: updated.defaultCurrency },
      correlationId: requestId
    });

    return NextResponse.json({ workspace: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "workspace.manage");

    await prisma.workspace.update({
      where: { id: workspaceId },
      data: { status: "ARCHIVED", archivedAt: new Date() }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "workspace.archived",
      objectType: "workspace",
      objectId: workspaceId,
      correlationId: requestId
    });

    return NextResponse.json({ archived: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
