import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { clientUpdateSchema, DomainError, normalizeEmail } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; clientId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, clientId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "clients.write");
    const input = await parseJsonBody(request, clientUpdateSchema);

    const existing = await prisma.clientRecord.findFirst({
      where: { id: clientId, workspaceId }
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Client not found.", 404);
    }

    const updated = await prisma.clientRecord.update({
      where: { id: existing.id },
      data: {
        ...(input.clientType !== undefined ? { clientType: input.clientType } : {}),
        ...(input.legalName !== undefined ? { legalName: input.legalName } : {}),
        ...(input.displayName !== undefined
          ? { displayName: input.displayName, normalizedName: input.displayName.trim().toLowerCase() }
          : {}),
        ...(input.email !== undefined
          ? { email: input.email.trim(), normalizedEmail: normalizeEmail(input.email) }
          : {}),
        ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
        ...(input.taxId !== undefined ? { taxId: input.taxId || null } : {}),
        ...(input.countryCode !== undefined ? { countryCode: input.countryCode || null } : {}),
        ...(input.streetAddress !== undefined ? { streetAddress: input.streetAddress || null } : {}),
        ...(input.city !== undefined ? { city: input.city || null } : {}),
        ...(input.postalCode !== undefined ? { postalCode: input.postalCode || null } : {}),
        ...(input.defaultCurrency !== undefined ? { defaultCurrency: input.defaultCurrency } : {}),
        ...(input.paymentTerms !== undefined ? { paymentTerms: input.paymentTerms ?? null } : {}),
        ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes || null } : {}),
        ...(input.tags !== undefined ? { tags: input.tags } : {})
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "client.updated",
      objectType: "client_record",
      objectId: updated.id,
      correlationId: requestId
    });

    return NextResponse.json({ client: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; clientId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, clientId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "clients.write");

    const existing = await prisma.clientRecord.findFirst({
      where: { id: clientId, workspaceId }
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Client not found.", 404);
    }

    // Always archive instead of hard-deleting to preserve historical invoice integrity
    await prisma.clientRecord.update({
      where: { id: existing.id },
      data: { status: "ARCHIVED", archivedAt: new Date() }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "client.archived",
      objectType: "client_record",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ archived: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
