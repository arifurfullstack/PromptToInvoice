import { NextResponse } from "next/server";
import { withTransaction } from "@prompttoinvoice/db";
import { onboardingBusinessSchema } from "@prompttoinvoice/domain";
import { requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import {
  assignStarterSubscription,
  recordAuditLog,
  slugifyWorkspaceName
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const input = await parseJsonBody(request, onboardingBusinessSchema);

    const result = await withTransaction(async (tx) => {
      // Idempotency: reuse owner's existing uncompleted or primary workspace instead of duplicating
      let workspace = await tx.workspace.findFirst({
        where: { ownerUserId: auth.user.id, status: "ACTIVE" },
        orderBy: { createdAt: "asc" }
      });

      if (!workspace) {
        workspace = await tx.workspace.create({
          data: {
            name: input.workspaceName,
            slug: slugifyWorkspaceName(input.workspaceName),
            ownerUserId: auth.user.id,
            defaultCurrency: input.defaultCurrency,
            timezone: input.timezone,
            onboardingCompleted: true,
            onboardingStep: 3
          }
        });

        await tx.membership.create({
          data: {
            workspaceId: workspace.id,
            userId: auth.user.id,
            role: "OWNER",
            status: "ACTIVE"
          }
        });

        await assignStarterSubscription(tx, workspace.id);
      } else {
        workspace = await tx.workspace.update({
          where: { id: workspace.id },
          data: {
            name: input.workspaceName,
            defaultCurrency: input.defaultCurrency,
            timezone: input.timezone,
            onboardingCompleted: true,
            onboardingStep: 3
          }
        });
      }

      // Idempotent primary business profile: update if default profile already exists
      const existingProfile = await tx.businessProfile.findFirst({
        where: { workspaceId: workspace.id, isDefault: true, status: "ACTIVE" }
      });

      const profile = existingProfile
        ? await tx.businessProfile.update({
            where: { id: existingProfile.id },
            data: {
              legalName: input.legalName,
              displayName: input.displayName,
              countryCode: input.countryCode,
              contactEmail: input.contactEmail,
              streetAddress: input.streetAddress || null,
              city: input.city || null,
              postalCode: input.postalCode || null,
              taxId: input.taxId || null,
              defaultCurrency: input.defaultCurrency,
              timezone: input.timezone,
              defaultTaxMode: input.defaultTaxMode,
              defaultPaymentTerms: input.defaultPaymentTerms
            }
          })
        : await tx.businessProfile.create({
            data: {
              workspaceId: workspace.id,
              legalName: input.legalName,
              displayName: input.displayName,
              countryCode: input.countryCode,
              contactEmail: input.contactEmail,
              streetAddress: input.streetAddress || null,
              city: input.city || null,
              postalCode: input.postalCode || null,
              taxId: input.taxId || null,
              defaultCurrency: input.defaultCurrency,
              timezone: input.timezone,
              defaultTaxMode: input.defaultTaxMode,
              defaultPaymentTerms: input.defaultPaymentTerms,
              isDefault: true
            }
          });

      await tx.invoiceSequence.upsert({
        where: {
          workspaceId_profileId_series: {
            workspaceId: workspace.id,
            profileId: profile.id,
            series: input.invoiceSeries.toUpperCase()
          }
        },
        update: {},
        create: {
          workspaceId: workspace.id,
          profileId: profile.id,
          series: input.invoiceSeries.toUpperCase(),
          nextNumber: 1,
          padding: 4
        }
      });

      return { workspace, profile };
    });

    await recordAuditLog({
      workspaceId: result.workspace.id,
      actorUserId: auth.user.id,
      action: "onboarding.completed",
      objectType: "business_profile",
      objectId: result.profile.id,
      after: {
        workspaceName: result.workspace.name,
        profileDisplayName: result.profile.displayName,
        currency: result.profile.defaultCurrency
      },
      correlationId: requestId
    });

    return NextResponse.json(
      {
        workspace: result.workspace,
        profile: result.profile,
        requestId
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
