import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { businessProfileCreateSchema, DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import {
  getWorkspaceEntitlements,
  recordAuditLog,
  requireWorkspaceAccess
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const includeArchived = new URL(request.url).searchParams.get("includeArchived") === "true";

    const [profiles, entitlements] = await Promise.all([
      prisma.businessProfile.findMany({
        where: {
          workspaceId,
          ...(includeArchived ? {} : { status: "ACTIVE" })
        },
        include: { invoiceSequences: true },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
      }),
      getWorkspaceEntitlements(workspaceId)
    ]);

    return NextResponse.json(
      { profiles, quota: entitlements.profiles, planName: entitlements.planName, requestId },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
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
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");
    const input = await parseJsonBody(request, businessProfileCreateSchema);

    const entitlements = await getWorkspaceEntitlements(workspaceId);
    if (
      !entitlements.profiles.isUnlimited &&
      entitlements.profiles.limit !== null &&
      entitlements.profiles.used >= entitlements.profiles.limit
    ) {
      throw new DomainError(
        "QUOTA_EXCEEDED",
        `Your ${entitlements.planName} plan allows ${entitlements.profiles.limit} active business profile(s). Upgrade to add more.`,
        429
      );
    }

    const profile = await withTransaction(async (tx) => {
      const existingCount = await tx.businessProfile.count({
        where: { workspaceId, status: "ACTIVE" }
      });

      const created = await tx.businessProfile.create({
        data: {
          workspaceId,
          legalName: input.legalName,
          displayName: input.displayName,
          registrationNumber: input.registrationNumber || null,
          taxId: input.taxId || null,
          countryCode: input.countryCode,
          region: input.region || null,
          streetAddress: input.streetAddress || null,
          city: input.city || null,
          postalCode: input.postalCode || null,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone || null,
          website: input.website || null,
          brandColor: input.brandColor || "#3730A3",
          defaultCurrency: input.defaultCurrency,
          timezone: input.timezone,
          locale: input.locale,
          defaultPaymentTerms: input.defaultPaymentTerms,
          defaultTaxMode: input.defaultTaxMode,
          defaultNotes: input.defaultNotes || null,
          defaultFooter: input.defaultFooter || null,
          paymentInstructions: input.paymentInstructions || null,
          isDefault: existingCount === 0
        }
      });

      await tx.invoiceSequence.create({
        data: {
          workspaceId,
          profileId: created.id,
          series: input.invoiceSeries.toUpperCase(),
          nextNumber: 1,
          padding: 4
        }
      });

      return created;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "profile.created",
      objectType: "business_profile",
      objectId: profile.id,
      after: { legalName: profile.legalName, defaultCurrency: profile.defaultCurrency },
      correlationId: requestId
    });

    return NextResponse.json({ profile, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
