import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, taxCodeUpdateSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; taxCodeId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, taxCodeId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");
    const input = await parseJsonBody(request, taxCodeUpdateSchema);

    const existing = await prisma.taxCode.findFirst({ where: { id: taxCodeId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "Tax code not found.", 404);

    const updated = await prisma.taxCode.update({
      where: { id: existing.id },
      data: {
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.jurisdiction !== undefined ? { jurisdiction: input.jurisdiction || null } : {}),
        ...(input.mode !== undefined ? { mode: input.mode } : {}),
        ...(input.rateDecimal !== undefined ? { rateDecimal: input.rateDecimal } : {}),
        ...(input.legalNote !== undefined ? { legalNote: input.legalNote || null } : {})
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "tax_code.updated",
      objectType: "tax_code",
      objectId: updated.id,
      correlationId: requestId
    });

    return NextResponse.json({ taxCode: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; taxCodeId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, taxCodeId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");

    const existing = await prisma.taxCode.findFirst({ where: { id: taxCodeId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "Tax code not found.", 404);

    await prisma.taxCode.update({
      where: { id: existing.id },
      data: { status: "ARCHIVED" }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "tax_code.archived",
      objectType: "tax_code",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ archived: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
