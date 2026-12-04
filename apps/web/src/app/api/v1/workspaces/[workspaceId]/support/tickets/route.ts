import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createTicketSchema = z.object({
  subject: z.string().trim().min(4, "Subject is required").max(160),
  category: z.enum(["general", "billing", "invoicing", "technical", "security"]).default("general"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  message: z.string().trim().min(10, "Describe your issue (at least 10 characters)").max(3000)
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const tickets = await prisma.supportTicket.findMany({
      where: { workspaceId },
      include: {
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: "asc" }
        }
      },
      orderBy: { updatedAt: "desc" },
      take: 50
    });
    return NextResponse.json({ tickets, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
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
    const ctx = await requireWorkspaceAccess(workspaceId);
    const input = await parseJsonBody(request, createTicketSchema);

    const ticket = await withTransaction(async (tx) => {
      return tx.supportTicket.create({
        data: {
          workspaceId,
          userId: ctx.user.id,
          subject: input.subject,
          category: input.category,
          priority: input.priority,
          status: "OPEN",
          messages: {
            create: {
              authorId: ctx.user.id,
              authorType: "USER",
              isInternal: false,
              body: input.message
            }
          }
        },
        include: { messages: true }
      });
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "support.ticket_created",
      objectType: "support_ticket",
      objectId: ticket.id,
      after: { category: ticket.category, priority: ticket.priority },
      correlationId: requestId
    });

    return NextResponse.json({ ticket, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
