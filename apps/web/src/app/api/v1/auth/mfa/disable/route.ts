import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, verifyPassword } from "@prompttoinvoice/domain";
import { requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const disableSchema = z.object({
  password: z.string().min(1, "Current password is required")
});

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireVerifiedAuth();
    const input = await parseJsonBody(request, disableSchema);

    const cred = await prisma.account.findFirst({
      where: { userId: ctx.user.id, providerId: "credential" }
    });
    if (!cred?.password || !(await verifyPassword(input.password, cred.password))) {
      throw new DomainError("UNAUTHENTICATED", "Incorrect password.", 401);
    }

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { mfaEnabled: false, mfaSecretEnc: null, mfaBackupCodes: [] }
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      action: "auth.mfa_disabled",
      objectType: "user",
      objectId: ctx.user.id,
      correlationId: requestId
    });

    return NextResponse.json({ mfaEnabled: false, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
