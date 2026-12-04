import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireStaffAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    await requireStaffAccess("admin.audit.read");
    const requests = await prisma.privacyRequest.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return NextResponse.json({ requests, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const updatePrivacySchema = z.object({
  requestId: z.string().uuid(),
  status: z.enum(["IN_REVIEW", "HOLD_RETENTION", "COMPLETED", "REJECTED"]),
  notes: z.string().trim().max(500).optional()
});

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.security.manage");
    const input = await parseJsonBody(request, updatePrivacySchema);

    const updated = await prisma.privacyRequest.update({
      where: { id: input.requestId },
      data: {
        status: input.status,
        ...(input.notes !== undefined ? { notes: input.notes } : {})
      }
    });

    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: "admin.privacy_request_updated",
      objectType: "privacy_request",
      objectId: updated.id,
      after: { status: updated.status },
      correlationId: requestId
    });

    return NextResponse.json({ request: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
