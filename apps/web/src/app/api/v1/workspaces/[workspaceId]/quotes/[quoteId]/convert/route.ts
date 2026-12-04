import { NextResponse } from "next/server";
import { withTransaction } from "@prompttoinvoice/db";
import { calculateInvoiceTotals, DomainError } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; quoteId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, quoteId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.draft.write");

    const invoice = await withTransaction(async (tx) => {
      const quote = await tx.quote.findFirst({ where: { id: quoteId, workspaceId } });
      if (!quote) throw new DomainError("NOT_FOUND", "Quote not found.", 404);
      if (quote.status === "CONVERTED" && quote.convertedInvoiceId) {
        throw new DomainError("CONFLICT", "Quote has already been converted to an invoice.", 409);
      }

      const rawLines = quote.linesJson as {
        sortOrder: number;
        description: string;
        quantity: string;
        unit?: string;
        unitPrice: string;
        taxRate?: string;
      }[];

      const calc = calculateInvoiceTotals({
        currency: quote.currency as "USD" | "EUR",
        taxMode: quote.taxMode as "EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE",
        lines: rawLines.map((l, idx) => ({
          sortOrder: l.sortOrder ?? idx + 1,
          description: l.description,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          taxRate: l.taxRate ?? "0"
        }))
      });

      const inv = await tx.invoice.create({
        data: {
          workspaceId,
          profileId: quote.profileId,
          clientId: quote.clientId,
          draftReference: `From ${quote.quoteNumber}`,
          currency: calc.currency,
          taxMode: calc.taxMode,
          documentState: "DRAFT",
          subtotalAmount: calc.subtotalAmount,
          discountAmount: calc.discountAmount,
          taxAmount: calc.taxAmount,
          totalAmount: calc.totalAmount,
          amountDue: calc.totalAmount,
          publicNotes: quote.notes,
          items: {
            create: calc.lines.map((l) => ({
              workspaceId,
              sortOrder: l.sortOrder,
              description: l.description,
              quantity: l.quantity,
              unit: rawLines.find((r) => r.sortOrder === l.sortOrder)?.unit ?? "hour",
              unitPrice: l.unitPrice,
              lineDiscountAmount: l.lineDiscountAmount,
              allocatedDocDiscount: l.allocatedDocDiscount,
              taxRateDecimal: l.taxRate,
              netAmount: l.netAmount,
              taxAmount: l.taxAmount,
              grossAmount: l.grossAmount
            }))
          }
        }
      });

      await tx.quote.update({
        where: { id: quote.id },
        data: { status: "CONVERTED", convertedInvoiceId: inv.id }
      });

      return inv;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "quote.converted_to_draft",
      objectType: "invoice",
      objectId: invoice.id,
      correlationId: requestId
    });

    return NextResponse.json({ invoice, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
