import { NextResponse } from "next/server";
import { withTransaction } from "@prompttoinvoice/db";
import { DomainError, sha256Hex } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import {
  getWorkspaceEntitlements,
  recordAuditLog,
  requireWorkspaceAccess
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.issue");

    const entitlements = await getWorkspaceEntitlements(workspaceId);
    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const issued = await withTransaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, workspaceId },
        include: {
          profile: true,
          client: true,
          items: { orderBy: { sortOrder: "asc" } },
          taxBreakdowns: true
        }
      });

      if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
      if (invoice.documentState !== "DRAFT") {
        throw new DomainError("CONFLICT", "Invoice has already been issued or voided.", 409);
      }
      if (!invoice.client) {
        throw new DomainError("VALIDATION_ERROR", "Select a client before issuing this invoice.", 422);
      }
      if (invoice.items.length === 0) {
        throw new DomainError("VALIDATION_ERROR", "Add at least one line item before issuing.", 422);
      }

      // Enforce monthly issued invoice quota atomically (SUB-01: Starter 5/month)
      const bucket = await tx.usageBucket.upsert({
        where: {
          workspaceId_featureKey_periodStart: {
            workspaceId,
            featureKey: "invoices.issued_per_month",
            periodStart
          }
        },
        update: {},
        create: {
          workspaceId,
          featureKey: "invoices.issued_per_month",
          periodStart,
          periodEnd,
          reserved: 0,
          consumed: 0
        }
      });

      if (
        !entitlements.invoicesPerMonth.isUnlimited &&
        entitlements.invoicesPerMonth.limit !== null &&
        bucket.consumed >= entitlements.invoicesPerMonth.limit
      ) {
        throw new DomainError(
          "QUOTA_EXCEEDED",
          `Your ${entitlements.planName} plan allows ${entitlements.invoicesPerMonth.limit} issued invoices per month. Upgrade to issue more.`,
          429
        );
      }

      // Atomically lock & increment profile invoice sequence
      const seq = await tx.invoiceSequence.upsert({
        where: {
          workspaceId_profileId_series: {
            workspaceId,
            profileId: invoice.profileId,
            series: invoice.series
          }
        },
        update: {
          nextNumber: { increment: 1 },
          version: { increment: 1 }
        },
        create: {
          workspaceId,
          profileId: invoice.profileId,
          series: invoice.series,
          nextNumber: 2,
          padding: 4
        }
      });

      const allocatedSeqNum = seq.nextNumber - 1;
      const formattedNumber = `${invoice.series}-${String(allocatedSeqNum).padStart(seq.padding, "0")}`;

      const issuerSnapshot = {
        legalName: invoice.profile.legalName,
        displayName: invoice.profile.displayName,
        taxId: invoice.profile.taxId,
        registrationNumber: invoice.profile.registrationNumber,
        countryCode: invoice.profile.countryCode,
        streetAddress: invoice.profile.streetAddress,
        city: invoice.profile.city,
        postalCode: invoice.profile.postalCode,
        contactEmail: invoice.profile.contactEmail
      };

      const clientSnapshot = {
        legalName: invoice.client.legalName,
        displayName: invoice.client.displayName,
        email: invoice.client.email,
        taxId: invoice.client.taxId,
        countryCode: invoice.client.countryCode,
        streetAddress: invoice.client.streetAddress,
        city: invoice.client.city,
        postalCode: invoice.client.postalCode
      };

      const issueDate = invoice.issueDate ?? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const dueDate =
        invoice.dueDate ??
        new Date(issueDate.getTime() + invoice.profile.defaultPaymentTerms * 24 * 60 * 60 * 1000);

      const updated = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          number: formattedNumber,
          issueDate,
          dueDate,
          documentState: "ISSUED",
          issuedAt: now,
          issuerSnapshot,
          clientSnapshot,
          version: { increment: 1 }
        },
        include: { items: true, taxBreakdowns: true }
      });

      const snapshotPayload = {
        number: formattedNumber,
        currency: updated.currency,
        taxMode: updated.taxMode,
        policyVersion: updated.calculationPolicyVersion,
        issuer: issuerSnapshot,
        client: clientSnapshot,
        totals: {
          subtotal: updated.subtotalAmount.toString(),
          discount: updated.discountAmount.toString(),
          tax: updated.taxAmount.toString(),
          total: updated.totalAmount.toString()
        },
        items: updated.items.map((i) => ({
          description: i.description,
          quantity: i.quantity.toString(),
          unitPrice: i.unitPrice.toString(),
          net: i.netAmount.toString(),
          tax: i.taxAmount.toString(),
          gross: i.grossAmount.toString()
        }))
      };

      await tx.invoiceVersion.create({
        data: {
          workspaceId,
          invoiceId: updated.id,
          version: 1,
          snapshotJson: snapshotPayload,
          contentHash: sha256Hex(JSON.stringify(snapshotPayload)),
          createdById: ctx.user.id,
          reason: "INITIAL_ISSUE"
        }
      });

      await tx.usageBucket.update({
        where: { id: bucket.id },
        data: { consumed: { increment: 1 } }
      });

      await tx.usageEvent.create({
        data: {
          workspaceId,
          featureKey: "invoices.issued_per_month",
          requestId: `issue:${updated.id}`,
          quantity: 1,
          status: "CONSUMED"
        }
      });

      await tx.invoiceEvent.create({
        data: {
          workspaceId,
          invoiceId: updated.id,
          eventType: "INVOICE_ISSUED",
          actorUserId: ctx.user.id,
          metadata: { number: formattedNumber, total: updated.totalAmount.toString(), currency: updated.currency }
        }
      });

      await tx.outboxEvent.create({
        data: {
          workspaceId,
          eventType: "invoice.issued",
          dedupeKey: `invoice.issued:${updated.id}`,
          payload: { invoiceId: updated.id, number: formattedNumber }
        }
      });

      return updated;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.issued",
      objectType: "invoice",
      objectId: issued.id,
      after: { number: issued.number, totalAmount: issued.totalAmount.toString(), currency: issued.currency },
      correlationId: requestId
    });

    return NextResponse.json({ invoice: issued, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
