import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, taxCodeCreateSchema } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);
    const taxCodes = await prisma.taxCode.findMany({
      where: { workspaceId, status: "ACTIVE" },
      orderBy: { code: "asc" }
    });
    return NextResponse.json({ taxCodes, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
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
    const input = await parseJsonBody(request, taxCodeCreateSchema);

    const existing = await prisma.taxCode.findUnique({
      where: { workspaceId_code: { workspaceId, code: input.code } }
    });
    if (existing) {
      throw new DomainError("CONFLICT", `Tax code ${input.code} already exists in this workspace.`, 409);
    }

    const effectiveRate =
      input.mode === "EXEMPT" || input.mode === "REVERSE_CHARGE" ? "0" : input.rateDecimal;

    const taxCode = await prisma.taxCode.create({
      data: {
        workspaceId,
        profileId: input.profileId ?? null,
        code: input.code,
        label: input.label,
        jurisdiction: input.jurisdiction || null,
        mode: input.mode,
        rateDecimal: effectiveRate,
        legalNote: input.legalNote || null
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "tax_code.created",
      objectType: "tax_code",
      objectId: taxCode.id,
      after: { code: taxCode.code, mode: taxCode.mode, rate: effectiveRate },
      correlationId: requestId
    });

    return NextResponse.json({ taxCode, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
