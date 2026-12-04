import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, invoiceLineItemSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createRecurringSchema = z.object({
  profileId: z.string().uuid(),
  clientId: z.string().uuid(),
  name: z.string().trim().min(2).max(140),
  cadence: z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]).default("MONTHLY"),
  currency: z.enum(["USD", "EUR"]).default("USD"),
  taxMode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  nextRunDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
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
    const schedules = await prisma.recurringSchedule.findMany({
      where: { workspaceId },
      orderBy: { nextRunDate: "asc" }
    });
    return NextResponse.json({ schedules, requestId }, { status: 200 });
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
    const input = await parseJsonBody(request, createRecurringSchema);

    const [profile, client] = await Promise.all([
      prisma.businessProfile.findFirst({ where: { id: input.profileId, workspaceId, status: "ACTIVE" } }),
      prisma.clientRecord.findFirst({ where: { id: input.clientId, workspaceId, status: "ACTIVE" } })
    ]);
    if (!profile || !client) {
      throw new DomainError("VALIDATION_ERROR", "Invalid business profile or client.", 422);
    }

    const schedule = await prisma.recurringSchedule.create({
      data: {
        workspaceId,
        profileId: profile.id,
        clientId: client.id,
        name: input.name,
        cadence: input.cadence,
        currency: input.currency,
        taxMode: input.taxMode,
        linesJson: input.lines,
        nextRunDate: new Date(`${input.nextRunDate}T00:00:00.000Z`),
        isActive: true,
        autoCreateDraft: true
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "recurring.schedule_created",
      objectType: "recurring_schedule",
      objectId: schedule.id,
      after: { cadence: schedule.cadence, currency: schedule.currency },
      correlationId: requestId
    });

    return NextResponse.json({ schedule, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
