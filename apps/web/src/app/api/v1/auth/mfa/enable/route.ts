import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  decryptSecret,
  DomainError,
  mfaVerifySchema,
  verifyTotpCode
} from "@prompttoinvoice/domain";
import { getAuthSecret, requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireVerifiedAuth();
    const input = await parseJsonBody(request, mfaVerifySchema);

    const user = await prisma.user.findUnique({ where: { id: ctx.user.id } });
    if (!user?.mfaSecretEnc) {
      throw new DomainError("VALIDATION_ERROR", "Run 2FA setup first before enabling.", 400);
    }

    const secret = decryptSecret(user.mfaSecretEnc, getAuthSecret());
    if (!verifyTotpCode(secret, input.code)) {
      throw new DomainError("VALIDATION_ERROR", "Invalid 6-digit authenticator code.", 422);
    }

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { mfaEnabled: true }
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      action: "auth.mfa_enabled",
      objectType: "user",
      objectId: ctx.user.id,
      correlationId: requestId
    });

    return NextResponse.json({ mfaEnabled: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
