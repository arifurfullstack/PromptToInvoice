import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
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
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.send");

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: { client: true, profile: true }
    });
    if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
    if (invoice.documentState !== "ISSUED") {
      throw new DomainError("CONFLICT", "Issue the invoice before sending by email.", 409);
    }
    if (!invoice.client?.email) {
      throw new DomainError("VALIDATION_ERROR", "Client does not have a valid email address.", 422);
    }

    const idempotencyKey = request.headers.get("idempotency-key") || `send:${invoice.id}:${Date.now()}`;
    const hasResend = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

    const attempt = await withTransaction(async (tx) => {
      const created = await tx.deliveryAttempt.create({
        data: {
          workspaceId,
          invoiceId: invoice.id,
          channel: "EMAIL",
          recipientEmail: invoice.client!.email,
          subject: `Invoice ${invoice.number} from ${invoice.profile.displayName}`,
          status: hasResend ? "QUEUED" : "FAILED",
          dedupeKey: idempotencyKey,
          errorMessage: hasResend ? null : "RESEND_API_KEY / EMAIL_FROM not configured on server"
        }
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { deliveryState: hasResend ? "QUEUED" : "FAILED" }
      });

      if (hasResend) {
        await tx.outboxEvent.create({
          data: {
            workspaceId,
            eventType: "invoice.email_requested",
            dedupeKey: idempotencyKey,
            payload: { invoiceId: invoice.id, deliveryAttemptId: created.id }
          }
        });
      }

      return created;
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.email_queued",
      objectType: "delivery_attempt",
      objectId: attempt.id,
      after: { status: attempt.status },
      correlationId: requestId
    });

    return NextResponse.json(
      {
        deliveryAttempt: { id: attempt.id, status: attempt.status },
        message: hasResend
          ? "Invoice email queued for durable delivery."
          : "Delivery attempt logged as FAILED: configure RESEND_API_KEY and EMAIL_FROM to dispatch external emails.",
        requestId
      },
      { status: 202 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
