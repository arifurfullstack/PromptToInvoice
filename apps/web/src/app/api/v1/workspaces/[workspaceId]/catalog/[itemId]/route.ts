import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { catalogItemUpdateSchema, DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; itemId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, itemId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "catalog.write");
    const input = await parseJsonBody(request, catalogItemUpdateSchema);

    const existing = await prisma.catalogItem.findFirst({ where: { id: itemId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "Catalog item not found.", 404);

    const updated = await prisma.catalogItem.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined
          ? { name: input.name, normalizedName: input.name.trim().toLowerCase() }
          : {}),
        ...(input.sku !== undefined ? { sku: input.sku || null } : {}),
        ...(input.description !== undefined ? { description: input.description || null } : {}),
        ...(input.unit !== undefined ? { unit: input.unit } : {}),
        ...(input.defaultQuantity !== undefined ? { defaultQuantity: input.defaultQuantity } : {}),
        ...(input.unitPrice !== undefined ? { unitPrice: input.unitPrice } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.taxCodeId !== undefined ? { taxCodeId: input.taxCodeId ?? null } : {}),
        ...(input.category !== undefined ? { category: input.category || null } : {})
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "catalog.item_updated",
      objectType: "catalog_item",
      objectId: updated.id,
      correlationId: requestId
    });

    return NextResponse.json({ item: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; itemId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, itemId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "catalog.write");

    const existing = await prisma.catalogItem.findFirst({ where: { id: itemId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "Catalog item not found.", 404);

    await prisma.catalogItem.update({
      where: { id: existing.id },
      data: { status: "ARCHIVED", archivedAt: new Date() }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "catalog.item_archived",
      objectType: "catalog_item",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ archived: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
