import { NextResponse } from "next/server";
import Decimal from "decimal.js";
import { withTransaction } from "@prompttoinvoice/db";
import { DomainError, recordPaymentSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "payments.record");
    const input = await parseJsonBody(request, recordPaymentSchema);

    const amountDec = new Decimal(input.amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    if (amountDec.lte(0)) {
      throw new DomainError("VALIDATION_ERROR", "Payment amount must be greater than zero.", 422);
    }

    const result = await withTransaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({ where: { id: invoiceId, workspaceId } });
      if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
      if (invoice.documentState !== "ISSUED") {
        throw new DomainError("CONFLICT", "Payments can only be recorded on issued invoices.", 409);
      }
      if (invoice.currency !== input.currency) {
        throw new DomainError(
          "VALIDATION_ERROR",
          `Payment currency (${input.currency}) must match invoice currency (${invoice.currency}).`,
          422
        );
      }

      const openDue = new Decimal(invoice.amountDue.toString());
      if (amountDec.gt(openDue)) {
        throw new DomainError(
          "VALIDATION_ERROR",
          `Payment (${amountDec.toFixed(2)}) exceeds remaining open balance (${openDue.toFixed(2)}).`,
          422
        );
      }

      const payment = await tx.payment.create({
        data: {
          workspaceId,
          profileId: invoice.profileId,
          amount: amountDec.toFixed(2),
          currency: invoice.currency,
          method: input.method,
          source: "MANUAL",
          status: "FINALIZED",
          reference: input.reference || null,
          internalNote: input.internalNote || null,
          occurredAt: new Date(`${input.occurredAt}T00:00:00.000Z`),
          recordedByUserId: ctx.user.id
        }
      });

      await tx.paymentAllocation.create({
        data: {
          workspaceId,
          paymentId: payment.id,
          invoiceId: invoice.id,
          amount: amountDec.toFixed(2),
          currency: invoice.currency
        }
      });

      const newPaid = new Decimal(invoice.amountPaid.toString()).plus(amountDec);
      const newDue = openDue.minus(amountDec);
      const newSettlement = newDue.lte(0) ? "PAID" : "PARTIALLY_PAID";

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          amountPaid: newPaid.toFixed(2),
          amountDue: newDue.toFixed(2),
          settlementState: newSettlement,
          version: { increment: 1 }
        }
      });

      await tx.invoiceEvent.create({
        data: {
          workspaceId,
          invoiceId: invoice.id,
          eventType: "PAYMENT_RECORDED",
          actorUserId: ctx.user.id,
          metadata: {
            paymentId: payment.id,
            amount: amountDec.toFixed(2),
            currency: invoice.currency,
            source: "MANUAL",
            settlementState: newSettlement
          }
        }
      });

      return { payment, invoice: updatedInvoice };
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "payment.recorded_manual",
      objectType: "payment",
      objectId: result.payment.id,
      after: { amount: amountDec.toFixed(2), currency: result.payment.currency },
      correlationId: requestId
    });

    return NextResponse.json(
      { payment: result.payment, invoice: result.invoice, requestId },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
