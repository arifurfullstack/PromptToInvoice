import { NextResponse } from "next/server";
import Decimal from "decimal.js";
import { withTransaction } from "@prompttoinvoice/db";
import { DomainError, reversePaymentSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string; paymentId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, paymentId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "payments.reverse");
    const input = await parseJsonBody(request, reversePaymentSchema);

    const reversed = await withTransaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, workspaceId },
        include: { allocations: true }
      });
      if (!payment) throw new DomainError("NOT_FOUND", "Payment not found.", 404);
      if (payment.status !== "FINALIZED") {
        throw new DomainError("CONFLICT", "Only finalized payments can be reversed.", 409);
      }

      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: { status: "REVERSED", reversalReason: input.reason }
      });

      for (const alloc of payment.allocations) {
        const inv = await tx.invoice.findUnique({ where: { id: alloc.invoiceId } });
        if (!inv) continue;
        const amt = new Decimal(alloc.amount.toString());
        const newPaid = Decimal.max(0, new Decimal(inv.amountPaid.toString()).minus(amt));
        const newDue = new Decimal(inv.totalAmount.toString())
          .minus(new Decimal(inv.amountCredited.toString()))
          .minus(newPaid);
        const settlementState = newPaid.lte(0) ? "UNPAID" : newDue.lte(0) ? "PAID" : "PARTIALLY_PAID";

        await tx.invoice.update({
          where: { id: inv.id },
          data: {
            amountPaid: newPaid.toFixed(2),
            amountDue: Decimal.max(0, newDue).toFixed(2),
            settlementState,
            version: { increment: 1 }
          }
        });

        await tx.invoiceEvent.create({
          data: {
            workspaceId,
            invoiceId: inv.id,
            eventType: "PAYMENT_REVERSED",
            actorUserId: ctx.user.id,
            metadata: { paymentId: payment.id, amount: amt.toFixed(2), reason: input.reason }
          }
        });
      }

      return updatedPayment;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "payment.reversed",
      objectType: "payment",
      objectId: reversed.id,
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ payment: reversed, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
