import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { calculateInvoiceTotals, DomainError, invoiceLineItemSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createQuoteSchema = z.object({
  profileId: z.string().uuid(),
  clientId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2).max(160),
  currency: z.enum(["USD", "EUR"]).default("USD"),
  taxMode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  lines: z.array(invoiceLineItemSchema).min(1).max(100)
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const quotes = await prisma.quote.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return NextResponse.json({ quotes, requestId }, { status: 200 });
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
    const input = await parseJsonBody(request, createQuoteSchema);

    const profile = await prisma.businessProfile.findFirst({
      where: { id: input.profileId, workspaceId, status: "ACTIVE" }
    });
    if (!profile) throw new DomainError("VALIDATION_ERROR", "Invalid business profile.", 422);

    const calc = calculateInvoiceTotals({
      currency: input.currency,
      taxMode: input.taxMode,
      lines: input.lines
    });

    const count = await prisma.quote.count({ where: { workspaceId } });
    const quoteNumber = `QT-${String(count + 1).padStart(4, "0")}`;

    const quote = await prisma.quote.create({
      data: {
        workspaceId,
        profileId: profile.id,
        clientId: input.clientId ?? null,
        quoteNumber,
        title: input.title,
        currency: calc.currency,
        taxMode: calc.taxMode,
        status: "DRAFT",
        validUntil: input.validUntil ? new Date(`${input.validUntil}T00:00:00.000Z`) : null,
        linesJson: input.lines,
        subtotalAmount: calc.subtotalAmount,
        taxAmount: calc.taxAmount,
        totalAmount: calc.totalAmount,
        notes: input.notes ?? null
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "quote.created",
      objectType: "quote",
      objectId: quote.id,
      after: { quoteNumber, totalAmount: calc.totalAmount },
      correlationId: requestId
    });

    return NextResponse.json({ quote, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
