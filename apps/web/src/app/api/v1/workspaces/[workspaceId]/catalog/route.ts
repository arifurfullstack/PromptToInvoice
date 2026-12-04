import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { catalogItemCreateSchema, DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, "catalog.read");
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";

    const items = await prisma.catalogItem.findMany({
      where: {
        workspaceId,
        status: "ACTIVE",
        ...(q ? { normalizedName: { contains: q } } : {})
      },
      include: { taxCode: { select: { id: true, code: true, label: true, rateDecimal: true, mode: true } } },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return NextResponse.json({ items, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "catalog.write");
    const input = await parseJsonBody(request, catalogItemCreateSchema);

    if (input.taxCodeId) {
      const validTax = await prisma.taxCode.findFirst({
        where: { id: input.taxCodeId, workspaceId, status: "ACTIVE" }
      });
      if (!validTax) {
        throw new DomainError("VALIDATION_ERROR", "Selected tax code does not belong to this workspace.", 422);
      }
    }

    const item = await prisma.catalogItem.create({
      data: {
        workspaceId,
        profileId: input.profileId ?? null,
        sku: input.sku || null,
        name: input.name,
        normalizedName: input.name.trim().toLowerCase(),
        description: input.description || null,
        unit: input.unit,
        defaultQuantity: input.defaultQuantity,
        unitPrice: input.unitPrice,
        currency: input.currency,
        taxCodeId: input.taxCodeId ?? null,
        category: input.category || null
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "catalog.item_created",
      objectType: "catalog_item",
      objectId: item.id,
      after: { name: item.name, currency: item.currency },
      correlationId: requestId
    });

    return NextResponse.json({ item, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
