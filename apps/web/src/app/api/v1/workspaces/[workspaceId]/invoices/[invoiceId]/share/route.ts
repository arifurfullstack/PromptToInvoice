import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, generateSecureToken, sha256Hex } from "@prompttoinvoice/domain";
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
    const ctx = await requireWorkspaceAccess(workspaceId, "invoices.send");

    const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, workspaceId } });
    if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);
    if (invoice.documentState !== "ISSUED") {
      throw new DomainError("CONFLICT", "Only issued invoices can be shared via client portal.", 409);
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

    const share = await prisma.shareToken.create({
      data: {
        workspaceId,
        invoiceId: invoice.id,
        tokenHash,
        scope: "VIEW_AND_DOWNLOAD",
        expiresAt
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "invoice.share_link_created",
      objectType: "share_token",
      objectId: share.id,
      correlationId: requestId
    });

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    return NextResponse.json(
      {
        shareId: share.id,
        shareUrl: `${appUrl}/i/${encodeURIComponent(rawToken)}`,
        expiresAt: expiresAt.toISOString(),
        requestId
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
