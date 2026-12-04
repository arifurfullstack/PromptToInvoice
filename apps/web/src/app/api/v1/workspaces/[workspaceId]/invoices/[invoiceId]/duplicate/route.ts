import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.draft.write");

    const source = await prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: { items: true, taxBreakdowns: true }
    });
    if (!source) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);

    const copy = await withTransaction(async (tx) => {
      return tx.invoice.create({
        data: {
          workspaceId,
          profileId: source.profileId,
          clientId: source.clientId,
          series: source.series,
          draftReference: source.number ? `Copy of ${source.number}` : "Copy of draft",
          currency: source.currency,
          locale: source.locale,
          taxMode: source.taxMode,
          documentState: "DRAFT",
          deliveryState: "NOT_SENT",
          settlementState: "UNPAID",
          calculationPolicyVersion: source.calculationPolicyVersion,
          subtotalAmount: source.subtotalAmount,
          discountAmount: source.discountAmount,
          taxAmount: source.taxAmount,
          totalAmount: source.totalAmount,
          amountPaid: "0.00",
          amountCredited: "0.00",
          amountDue: source.totalAmount,
          publicNotes: source.publicNotes,
          internalNotes: source.internalNotes,
          paymentInstructions: source.paymentInstructions,
          items: {
            create: source.items.map((i) => ({
              workspaceId,
              sortOrder: i.sortOrder,
              description: i.description,
              quantity: i.quantity,
              unit: i.unit,
              unitPrice: i.unitPrice,
              lineDiscountAmount: i.lineDiscountAmount,
              allocatedDocDiscount: i.allocatedDocDiscount,
              taxCodeSnapshot: i.taxCodeSnapshot,
              taxLabelSnapshot: i.taxLabelSnapshot,
              taxRateDecimal: i.taxRateDecimal,
              netAmount: i.netAmount,
              taxAmount: i.taxAmount,
              grossAmount: i.grossAmount
            }))
          }
        }
      });
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.duplicated",
      objectType: "invoice",
      objectId: copy.id,
      after: { sourceInvoiceId: source.id },
      correlationId: requestId
    });

    return NextResponse.json({ invoice: copy, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
