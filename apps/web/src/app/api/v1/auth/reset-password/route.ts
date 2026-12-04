import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import {
  DomainError,
  hashPassword,
  resetPasswordSchema,
  sha256Hex
} from "@prompttoinvoice/domain";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";
import { clearSessionCookies } from "@/lib/server/session";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:reset-password", 10, 15 * 60 * 1000);
    const input = await parseJsonBody(request, resetPasswordSchema);
    const tokenHash = sha256Hex(input.token);

    const record = await prisma.verification.findFirst({
      where: {
        value: tokenHash,
        identifier: { startsWith: "reset-password:" }
      }
    });

    if (!record || record.expiresAt < new Date()) {
      throw new DomainError("VALIDATION_ERROR", "This reset link is invalid or has expired.", 400);
    }

    const userId = record.identifier.replace("reset-password:", "");
    const newHash = await hashPassword(input.password);

    await withTransaction(async (tx) => {
      const existingCred = await tx.account.findFirst({
        where: { userId, providerId: "credential" }
      });

      if (existingCred) {
        await tx.account.update({
          where: { id: existingCred.id },
          data: { password: newHash }
        });
      } else {
        await tx.account.create({
          data: { userId, accountId: userId, providerId: "credential", password: newHash }
        });
      }

      // Single-use token cleanup & revoke all active sessions for security
      await tx.verification.deleteMany({
        where: { identifier: `reset-password:${userId}` }
      });
      await tx.session.deleteMany({ where: { userId } });
    });

    await clearSessionCookies();

    await recordAuditLog({
      actorUserId: userId,
      action: "auth.password_reset",
      objectType: "user",
      objectId: userId,
      correlationId: requestId
    });

    return NextResponse.json(
      { reset: true, message: "Password updated. All previous sessions have been revoked.", requestId },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
