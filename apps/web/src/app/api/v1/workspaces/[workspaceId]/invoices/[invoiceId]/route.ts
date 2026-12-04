import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import {
  calculateInvoiceTotals,
  DomainError,
  invoiceDraftUpdateSchema
} from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: {
        profile: true,
        client: true,
        items: { orderBy: { sortOrder: "asc" } },
        taxBreakdowns: true,
        events: { orderBy: { occurredAt: "desc" }, take: 30 },
        shareTokens: { where: { revokedAt: null }, orderBy: { createdAt: "desc" } },
        deliveryAttempts: { orderBy: { createdAt: "desc" }, take: 10 },
        paymentAllocations: {
          include: { payment: true },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!invoice) {
      throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
    }

    return NextResponse.json({ invoice, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.draft.write");
    const input = await parseJsonBody(request, invoiceDraftUpdateSchema);

    const existing = await prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: { items: true }
    });
    if (!existing) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
    if (existing.documentState !== "DRAFT") {
      throw new DomainError(
        "FORBIDDEN",
        "Issued or voided invoices are immutable and cannot be edited. Create a credit note or duplicate instead.",
        403
      );
    }
    if (existing.version !== input.version) {
      throw new DomainError(
        "CONFLICT",
        "This draft was modified in another session. Refresh to load the latest version.",
        409
      );
    }

    const currency = (input.currency ?? existing.currency) as "USD" | "EUR";
    const taxMode = (input.taxMode ?? existing.taxMode) as "EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE";
    const lines =
      input.lines ??
      existing.items.map((item) => ({
        sortOrder: item.sortOrder,
        description: item.description,
        quantity: item.quantity.toString(),
        unit: item.unit,
        unitPrice: item.unitPrice.toString(),
        taxCode: item.taxCodeSnapshot,
        taxLabel: item.taxLabelSnapshot,
        taxRate: item.taxRateDecimal.toString()
      }));

    const calc = calculateInvoiceTotals({
      currency,
      taxMode,
      documentDiscountType: input.documentDiscountType ?? existing.documentDiscountType,
      documentDiscountValue: input.documentDiscountValue ?? existing.documentDiscountValue?.toString() ?? null,
      lines
    });

    const updated = await withTransaction(async (tx) => {
      await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });
      await tx.invoiceTaxBreakdown.deleteMany({ where: { invoiceId: existing.id } });

      return tx.invoice.update({
        where: { id: existing.id },
        data: {
          ...(input.profileId !== undefined ? { profileId: input.profileId } : {}),
          ...(input.clientId !== undefined ? { clientId: input.clientId } : {}),
          ...(input.draftReference !== undefined ? { draftReference: input.draftReference } : {}),
          ...(input.purchaseOrderRef !== undefined ? { purchaseOrderRef: input.purchaseOrderRef } : {}),
          currency: calc.currency,
          taxMode: calc.taxMode,
          ...(input.issueDate !== undefined
            ? { issueDate: input.issueDate ? new Date(`${input.issueDate}T00:00:00.000Z`) : null }
            : {}),
          ...(input.dueDate !== undefined
            ? { dueDate: input.dueDate ? new Date(`${input.dueDate}T00:00:00.000Z`) : null }
            : {}),
          subtotalAmount: calc.subtotalAmount,
          discountAmount: calc.discountAmount,
          taxAmount: calc.taxAmount,
          totalAmount: calc.totalAmount,
          amountDue: calc.totalAmount,
          ...(input.publicNotes !== undefined ? { publicNotes: input.publicNotes } : {}),
          ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
          ...(input.paymentInstructions !== undefined ? { paymentInstructions: input.paymentInstructions } : {}),
          version: { increment: 1 },
          items: {
            create: calc.lines.map((l) => ({
              workspaceId,
              sortOrder: l.sortOrder,
              description: l.description,
              quantity: l.quantity,
              unit: lines.find((src) => src.sortOrder === l.sortOrder)?.unit ?? "hour",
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
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.draft_updated",
      objectType: "invoice",
      objectId: updated.id,
      after: { version: updated.version, totalAmount: calc.totalAmount },
      correlationId: requestId
    });

    return NextResponse.json({ invoice: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.draft.write");

    const existing = await prisma.invoice.findFirst({ where: { id: invoiceId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
    if (existing.documentState !== "DRAFT") {
      throw new DomainError("FORBIDDEN", "Issued or voided invoices cannot be deleted.", 403);
    }

    await withTransaction(async (tx) => {
      await tx.invoiceEvent.deleteMany({ where: { invoiceId: existing.id } });
      await tx.invoice.delete({ where: { id: existing.id } });
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.draft_deleted",
      objectType: "invoice",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ deleted: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
