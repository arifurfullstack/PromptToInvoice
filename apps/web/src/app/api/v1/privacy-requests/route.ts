import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const privacyReqSchema = z.object({
  type: z.enum(["EXPORT", "DELETION"]),
  workspaceId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(500).optional()
});

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const requests = await prisma.privacyRequest.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ requests, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const input = await parseJsonBody(request, privacyReqSchema);

    // Check if user owns workspaces with issued invoices -> automatic fiscal retention hold (PRIV-01)
    let retentionHold = false;
    if (input.type === "DELETION") {
      const issuedCount = await prisma.invoice.count({
        where: {
          documentState: "ISSUED",
          workspace: { ownerUserId: auth.user.id }
        }
      });
      retentionHold = issuedCount > 0;
    }

    const created = await prisma.privacyRequest.create({
      data: {
        userId: auth.user.id,
        workspaceId: input.workspaceId ?? null,
        type: input.type,
        status: retentionHold ? "HOLD_RETENTION" : "REQUESTED",
        retentionHold,
        notes: input.notes || null
      }
    });

    await recordAuditLog({
      actorUserId: auth.user.id,
      workspaceId: input.workspaceId ?? null,
      action: "privacy.request_created",
      objectType: "privacy_request",
      objectId: created.id,
      after: { type: created.type, status: created.status, retentionHold },
      correlationId: requestId
    });

    return NextResponse.json({ request: created, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
