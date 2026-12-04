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
    await requireStaffAccess("admin.overview.read");
    const flags = await prisma.featureFlag.findMany({ orderBy: { key: "asc" } });
    return NextResponse.json({ flags, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const toggleFlagSchema = z.object({
  key: z.string().min(2).max(100),
  isEnabled: z.boolean(),
  reason: z.string().min(3).max(300)
});

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.staff.manage");
    const input = await parseJsonBody(request, toggleFlagSchema);

    const updated = await prisma.featureFlag.update({
      where: { key: input.key },
      data: { isEnabled: input.isEnabled }
    });

    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: "admin.feature_flag_updated",
      objectType: "feature_flag",
      objectId: updated.id,
      after: { key: updated.key, isEnabled: updated.isEnabled },
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ flag: updated, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
