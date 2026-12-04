import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireStaffAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createLeadSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email().max(255),
  expectedValue: z.string().trim().regex(/^\d+(\.\d{1,2})?$/).optional(),
  expectedCurrency: z.enum(["USD", "EUR"]).default("USD"),
  notes: z.string().trim().max(2000).optional()
});

const updateStageSchema = z.object({
  leadId: z.string().uuid(),
  stage: z.enum(["NEW", "QUALIFIED", "DEMO", "PROPOSAL", "WON", "LOST"]),
  notes: z.string().trim().max(2000).optional()
});

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    await requireStaffAccess("admin.sales.read");
    const leads = await prisma.salesLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return NextResponse.json({ leads, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.sales.manage");
    const input = await parseJsonBody(request, createLeadSchema);
    const lead = await prisma.salesLead.create({
      data: {
        companyName: input.companyName,
        contactName: input.contactName,
        contactEmail: input.contactEmail,
        expectedValue: input.expectedValue ?? null,
        expectedCurrency: input.expectedCurrency,
        ownerStaffId: staffCtx.staff.id,
        notes: input.notes ?? null
      }
    });
    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: "sales.lead_created",
      objectType: "sales_lead",
      objectId: lead.id,
      correlationId: requestId
    });
    return NextResponse.json({ lead, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.sales.manage");
    const input = await parseJsonBody(request, updateStageSchema);
    const lead = await prisma.salesLead.update({
      where: { id: input.leadId },
      data: {
        stage: input.stage,
        ...(input.notes !== undefined ? { notes: input.notes } : {})
      }
    });
    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: "sales.lead_stage_updated",
      objectType: "sales_lead",
      objectId: lead.id,
      after: { stage: lead.stage },
      correlationId: requestId
    });
    return NextResponse.json({ lead, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
