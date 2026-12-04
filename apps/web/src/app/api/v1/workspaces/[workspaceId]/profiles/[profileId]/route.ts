import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { businessProfileUpdateSchema, DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; profileId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, profileId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");
    const input = await parseJsonBody(request, businessProfileUpdateSchema);

    const existing = await prisma.businessProfile.findFirst({
      where: { id: profileId, workspaceId }
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Business profile not found.", 404);
    }

    const updated = await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        ...(input.legalName !== undefined ? { legalName: input.legalName } : {}),
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.registrationNumber !== undefined ? { registrationNumber: input.registrationNumber || null } : {}),
        ...(input.taxId !== undefined ? { taxId: input.taxId || null } : {}),
        ...(input.countryCode !== undefined ? { countryCode: input.countryCode } : {}),
        ...(input.streetAddress !== undefined ? { streetAddress: input.streetAddress || null } : {}),
        ...(input.city !== undefined ? { city: input.city || null } : {}),
        ...(input.postalCode !== undefined ? { postalCode: input.postalCode || null } : {}),
        ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail } : {}),
        ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone || null } : {}),
        ...(input.brandColor !== undefined ? { brandColor: input.brandColor } : {}),
        ...(input.defaultCurrency !== undefined ? { defaultCurrency: input.defaultCurrency } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.defaultPaymentTerms !== undefined ? { defaultPaymentTerms: input.defaultPaymentTerms } : {}),
        ...(input.defaultTaxMode !== undefined ? { defaultTaxMode: input.defaultTaxMode } : {}),
        ...(input.defaultNotes !== undefined ? { defaultNotes: input.defaultNotes || null } : {}),
        ...(input.defaultFooter !== undefined ? { defaultFooter: input.defaultFooter || null } : {}),
        ...(input.paymentInstructions !== undefined ? { paymentInstructions: input.paymentInstructions || null } : {})
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action:
        input.paymentInstructions !== undefined &&
        input.paymentInstructions !== existing.paymentInstructions
          ? "profile.payment_instructions_updated"
          : "profile.updated",
      objectType: "business_profile",
      objectId: updated.id,
      before: { legalName: existing.legalName, defaultCurrency: existing.defaultCurrency },
      after: { legalName: updated.legalName, defaultCurrency: updated.defaultCurrency },
      correlationId: requestId
    });

    return NextResponse.json({ profile: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; profileId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, profileId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");

    const existing = await prisma.businessProfile.findFirst({
      where: { id: profileId, workspaceId }
    });
    if (!existing) {
      throw new DomainError("NOT_FOUND", "Business profile not found.", 404);
    }

    const activeCount = await prisma.businessProfile.count({
      where: { workspaceId, status: "ACTIVE" }
    });
    if (activeCount <= 1 && existing.status === "ACTIVE") {
      throw new DomainError(
        "CONFLICT",
        "Cannot archive your only active business profile.",
        409
      );
    }

    await prisma.businessProfile.update({
      where: { id: existing.id },
      data: { status: "ARCHIVED", archivedAt: new Date(), isDefault: false }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "profile.archived",
      objectType: "business_profile",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ archived: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
