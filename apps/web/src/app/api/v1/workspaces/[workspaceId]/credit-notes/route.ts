import { NextResponse } from "next/server";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createCreditNoteSchema = z.object({
  originalInvoiceId: z.string().uuid(),
  reason: z.string().trim().min(5, "Credit reason is required").max(500),
  amount: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Valid positive decimal required")
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const creditNotes = await prisma.creditNote.findMany({
      where: { workspaceId },
      include: { originalInvoice: { select: { id: true, number: true } } },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ creditNotes, requestId }, { status: 200 });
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
    const ctx = await requireWorkspaceAccess(workspaceId, "credit_notes.issue");
    const input = await parseJsonBody(request, createCreditNoteSchema);

    const creditAmt = new Decimal(input.amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    if (creditAmt.lte(0)) {
      throw new DomainError("VALIDATION_ERROR", "Credit amount must be greater than zero.", 422);
    }

    const creditNote = await withTransaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: input.originalInvoiceId, workspaceId }
      });
      if (!invoice) throw new DomainError("NOT_FOUND", "Original invoice not found.", 404);
      if (invoice.documentState !== "ISSUED") {
        throw new DomainError("CONFLICT", "Credit notes can only be issued against issued invoices.", 409);
      }

      const remainingCreditable = new Decimal(invoice.totalAmount.toString()).minus(
        new Decimal(invoice.amountCredited.toString())
      );
      if (creditAmt.gt(remainingCreditable)) {
        throw new DomainError(
          "VALIDATION_ERROR",
          `Credit (${creditAmt.toFixed(2)}) exceeds remaining creditable invoice total (${remainingCreditable.toFixed(2)}).`,
          422
        );
      }

      const seq = await tx.invoiceSequence.upsert({
        where: { workspaceId_profileId_series: { workspaceId, profileId: invoice.profileId, series: "CN" } },
        update: { nextNumber: { increment: 1 }, version: { increment: 1 } },
        create: { workspaceId, profileId: invoice.profileId, series: "CN", nextNumber: 2, padding: 4 }
      });
      const number = `CN-${String(seq.nextNumber - 1).padStart(seq.padding, "0")}`;

      const cn = await tx.creditNote.create({
        data: {
          workspaceId,
          profileId: invoice.profileId,
          originalInvoiceId: invoice.id,
          series: "CN",
          number,
          currency: invoice.currency,
          reason: input.reason,
          state: "ISSUED",
          subtotalAmount: creditAmt.toFixed(2),
          taxAmount: "0.00",
          totalAmount: creditAmt.toFixed(2),
          issuedAt: new Date()
        }
      });

      await tx.creditAllocation.create({
        data: {
          workspaceId,
          creditNoteId: cn.id,
          invoiceId: invoice.id,
          amount: creditAmt.toFixed(2),
          currency: invoice.currency
        }
      });

      const newCredited = new Decimal(invoice.amountCredited.toString()).plus(creditAmt);
      const newDue = Decimal.max(
        0,
        new Decimal(invoice.totalAmount.toString())
          .minus(newCredited)
          .minus(new Decimal(invoice.amountPaid.toString()))
      );
      const settlementState = newDue.lte(0) ? "PAID" : invoice.settlementState;

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          amountCredited: newCredited.toFixed(2),
          amountDue: newDue.toFixed(2),
          settlementState,
          version: { increment: 1 }
        }
      });

      await tx.invoiceEvent.create({
        data: {
          workspaceId,
          invoiceId: invoice.id,
          eventType: "CREDIT_NOTE_ISSUED",
          actorUserId: ctx.user.id,
          metadata: { creditNoteNumber: number, amount: creditAmt.toFixed(2), reason: input.reason }
        }
      });

      return cn;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "credit_note.issued",
      objectType: "credit_note",
      objectId: creditNote.id,
      after: { number: creditNote.number, totalAmount: creditNote.totalAmount.toString() },
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ creditNote, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
