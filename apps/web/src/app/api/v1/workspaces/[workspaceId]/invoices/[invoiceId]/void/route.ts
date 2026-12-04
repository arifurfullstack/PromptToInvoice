import { NextResponse } from "next/server";
import { withTransaction } from "@prompttoinvoice/db";
import { DomainError, invoiceVoidSchema } from "@prompttoinvoice/domain";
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
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.void");
    const input = await parseJsonBody(request, invoiceVoidSchema);

    const updated = await withTransaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({ where: { id: invoiceId, workspaceId } });
      if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
      if (invoice.documentState !== "ISSUED") {
        throw new DomainError("CONFLICT", "Only issued invoices can be voided.", 409);
      }
      if (Number(invoice.amountPaid) > 0) {
        throw new DomainError(
          "CONFLICT",
          "Cannot void an invoice with recorded payments. Reverse payments or issue a credit note instead.",
          409
        );
      }

      const voided = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          documentState: "VOID",
          voidedAt: new Date(),
          voidReason: input.reason,
          amountDue: "0.00",
          version: { increment: 1 }
        }
      });

      await tx.invoiceEvent.create({
        data: {
          workspaceId,
          invoiceId: voided.id,
          eventType: "INVOICE_VOIDED",
          actorUserId: ctx.user.id,
          metadata: { reason: input.reason }
        }
      });

      return voided;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.voided",
      objectType: "invoice",
      objectId: updated.id,
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ invoice: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
