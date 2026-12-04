import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import {
  calculateInvoiceTotals,
  DomainError,
  invoiceDraftCreateSchema
} from "@prompttoinvoice/domain";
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
    await requireWorkspaceAccess(workspaceId);
    const url = new URL(request.url);
    const state = url.searchParams.get("state");
    const currency = url.searchParams.get("currency");
    const q = url.searchParams.get("q")?.trim();

    const invoices = await prisma.invoice.findMany({
      where: {
        workspaceId,
        archivedAt: null,
        ...(state === "DRAFT" || state === "ISSUED" || state === "VOID" ? { documentState: state } : {}),
        ...(currency === "USD" || currency === "EUR" ? { currency } : {}),
        ...(q
          ? {
              OR: [
                { number: { contains: q, mode: "insensitive" } },
                { draftReference: { contains: q, mode: "insensitive" } },
                { client: { displayName: { contains: q, mode: "insensitive" } } }
              ]
            }
          : {})
      },
      include: {
        client: { select: { id: true, displayName: true, email: true } },
        profile: { select: { id: true, displayName: true } }
      },
      orderBy: [{ createdAt: "desc" }],
      take: 100
    });

    return NextResponse.json({ invoices, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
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
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.draft.write");
    const input = await parseJsonBody(request, invoiceDraftCreateSchema);

    const profile = await prisma.businessProfile.findFirst({
      where: { id: input.profileId, workspaceId, status: "ACTIVE" }
    });
    if (!profile) {
      throw new DomainError("VALIDATION_ERROR", "Selected business profile is invalid.", 422);
    }

    if (input.clientId) {
      const client = await prisma.clientRecord.findFirst({
        where: { id: input.clientId, workspaceId, status: "ACTIVE" }
      });
      if (!client) {
        throw new DomainError("VALIDATION_ERROR", "Selected client does not belong to this workspace.", 422);
      }
    }

    if (input.issueDate && input.dueDate && input.dueDate < input.issueDate) {
      throw new DomainError("VALIDATION_ERROR", "Due date cannot be earlier than issue date.", 422);
    }

    const calc = calculateInvoiceTotals({
      currency: input.currency,
      taxMode: input.taxMode,
      documentDiscountType: input.documentDiscountType ?? null,
      documentDiscountValue: input.documentDiscountValue ?? null,
      lines: input.lines
    });

    const invoice = await withTransaction(async (tx) => {
      const created = await tx.invoice.create({
        data: {
          workspaceId,
          profileId: profile.id,
          clientId: input.clientId ?? null,
          series: input.series.toUpperCase(),
          draftReference: input.draftReference || null,
          purchaseOrderRef: input.purchaseOrderRef || null,
          currency: calc.currency,
          locale: input.locale,
          taxMode: calc.taxMode,
          issueDate: input.issueDate ? new Date(`${input.issueDate}T00:00:00.000Z`) : null,
          supplyDate: input.supplyDate ? new Date(`${input.supplyDate}T00:00:00.000Z`) : null,
          dueDate: input.dueDate ? new Date(`${input.dueDate}T00:00:00.000Z`) : null,
          documentState: "DRAFT",
          deliveryState: "NOT_SENT",
          settlementState: "UNPAID",
          calculationPolicyVersion: calc.policyVersion,
          documentDiscountType: input.documentDiscountType ?? null,
          documentDiscountValue: input.documentDiscountValue ?? null,
          subtotalAmount: calc.subtotalAmount,
          discountAmount: calc.discountAmount,
          taxAmount: calc.taxAmount,
          totalAmount: calc.totalAmount,
          amountPaid: "0.00",
          amountCredited: "0.00",
          amountDue: calc.totalAmount,
          publicNotes: input.publicNotes ?? profile.defaultNotes,
          internalNotes: input.internalNotes ?? null,
          paymentInstructions: input.paymentInstructions ?? profile.paymentInstructions,
          items: {
            create: calc.lines.map((l) => ({
              workspaceId,
              sortOrder: l.sortOrder,
              description: l.description,
              quantity: l.quantity,
              unit: input.lines.find((src) => src.sortOrder === l.sortOrder)?.unit ?? "hour",
              unitPrice: l.unitPrice,
              lineDiscountAmount: l.lineDiscountAmount,
              allocatedDocDiscount: l.allocatedDocDiscount,
              taxCodeSnapshot: l.taxCode,
              taxLabelSnapshot: l.taxLabel,
              taxRateDecimal: l.taxRate,
              netAmount: l.netAmount,
              taxAmount: l.taxAmount,
              grossAmount: l.grossAmount
            }))
          },
          taxBreakdowns: {
            create: calc.taxBreakdowns.map((b) => ({
              workspaceId,
              taxCode: b.taxCode,
              taxLabel: b.taxLabel,
              rateDecimal: b.rateDecimal,
              taxableBase: b.taxableBase,
              taxAmount: b.taxAmount
            }))
          }
        },
        include: { items: true, taxBreakdowns: true }
      });

      await tx.invoiceEvent.create({
        data: {
          workspaceId,
          invoiceId: created.id,
          eventType: "DRAFT_CREATED",
          actorUserId: ctx.user.id,
          metadata: { totalAmount: calc.totalAmount, currency: calc.currency }
        }
      });

      return created;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.draft_created",
      objectType: "invoice",
      objectId: invoice.id,
      after: { totalAmount: calc.totalAmount, currency: calc.currency },
      correlationId: requestId
    });

    return NextResponse.json({ invoice, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
