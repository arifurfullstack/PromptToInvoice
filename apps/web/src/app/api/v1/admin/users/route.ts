import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireStaffAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    await requireStaffAccess("admin.users.read");
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        status: true,
        mfaEnabled: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { memberships: true, sessions: true } }
      }
    });
    return NextResponse.json({ users, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const updateUserSchema = z.object({
  userId: z.string().uuid(),
  action: z.enum(["SUSPEND", "REACTIVATE", "REVOKE_SESSIONS"]),
  reason: z.string().trim().min(5, "Audit reason required").max(400)
});

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.users.manage");
    const input = await parseJsonBody(request, updateUserSchema);

    if (input.userId === staffCtx.user.id && input.action === "SUSPEND") {
      throw new DomainError("FORBIDDEN", "Cannot suspend your own staff account.", 403);
    }

    await withTransaction(async (tx) => {
      if (input.action === "SUSPEND") {
        await tx.user.update({ where: { id: input.userId }, data: { status: "SUSPENDED" } });
        await tx.session.deleteMany({ where: { userId: input.userId } });
      } else if (input.action === "REACTIVATE") {
        await tx.user.update({ where: { id: input.userId }, data: { status: "ACTIVE" } });
      } else if (input.action === "REVOKE_SESSIONS") {
        await tx.session.deleteMany({ where: { userId: input.userId } });
      }
    });

    await recordAuditLog({
      actorUserId: staffCtx.user.id,
      actorType: "STAFF",
      action: `admin.user_${input.action.toLowerCase()}`,
      objectType: "user",
      objectId: input.userId,
      reason: input.reason,
      correlationId: requestId
    });

    return NextResponse.json({ updated: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
