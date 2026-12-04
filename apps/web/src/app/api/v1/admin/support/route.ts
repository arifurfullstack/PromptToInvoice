import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireStaffAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    await requireStaffAccess("admin.support.read");
    const tickets = await prisma.supportTicket.findMany({
      include: {
        workspace: { select: { name: true } },
        messages: { orderBy: { createdAt: "asc" } }
      },
      orderBy: { updatedAt: "desc" },
      take: 50
    });
    return NextResponse.json({ tickets, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const updateTicketSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"]).optional(),
  replyBody: z.string().trim().min(2).max(3000).optional(),
  isInternal: z.boolean().default(false)
});

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.support.manage");
    const input = await parseJsonBody(request, updateTicketSchema);

    await withTransaction(async (tx) => {
      if (input.status) {
        await tx.supportTicket.update({
          where: { id: input.ticketId },
          data: { status: input.status, assignedTo: staffCtx.user.id }
        });
      }
      if (input.replyBody) {
        await tx.ticketMessage.create({
          data: {
            ticketId: input.ticketId,
            authorId: staffCtx.user.id,
            authorType: "STAFF",
            isInternal: input.isInternal,
            body: input.replyBody
          }
        });
      }
    });

    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: "admin.support_ticket_updated",
      objectType: "support_ticket",
      objectId: input.ticketId,
      after: { status: input.status, hasReply: Boolean(input.replyBody) },
      correlationId: requestId
    });

    return NextResponse.json({ updated: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
