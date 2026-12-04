import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createRuleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  daysOffset: z.coerce.number().int().min(-30).max(180),
  timezone: z.string().trim().min(2).max(64).default("UTC"),
  isEnabled: z.boolean().default(true),
  subjectPrefix: z.string().trim().min(2).max(100).default("Payment reminder:")
});

const toggleRuleSchema = z.object({
  ruleId: z.string().uuid(),
  isEnabled: z.boolean()
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const [rules, runs] = await Promise.all([
      prisma.reminderRule.findMany({ where: { workspaceId }, orderBy: { daysOffset: "asc" } }),
      prisma.reminderRun.findMany({ where: { workspaceId }, orderBy: { createdAt: "desc" }, take: 30 })
    ]);
    return NextResponse.json({ rules, runs, requestId }, { status: 200 });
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
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");
    const input = await parseJsonBody(request, createRuleSchema);

    const rule = await prisma.reminderRule.create({
      data: { workspaceId, ...input }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "reminders.rule_created",
      objectType: "reminder_rule",
      objectId: rule.id,
      after: { daysOffset: rule.daysOffset, isEnabled: rule.isEnabled },
      correlationId: requestId
    });

    return NextResponse.json({ rule, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "profiles.manage");
    const input = await parseJsonBody(request, toggleRuleSchema);

    const existing = await prisma.reminderRule.findFirst({
      where: { id: input.ruleId, workspaceId }
    });
    if (!existing) throw new DomainError("NOT_FOUND", "Reminder rule not found.", 404);

    const rule = await prisma.reminderRule.update({
      where: { id: existing.id },
      data: { isEnabled: input.isEnabled }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "reminders.rule_toggled",
      objectType: "reminder_rule",
      objectId: rule.id,
      after: { isEnabled: rule.isEnabled },
      correlationId: requestId
    });

    return NextResponse.json({ rule, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
