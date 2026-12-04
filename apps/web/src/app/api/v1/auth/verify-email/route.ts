import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError, sha256Hex, verifyEmailSchema } from "@prompttoinvoice/domain";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:verify-email", 20, 15 * 60 * 1000);
    const input = await parseJsonBody(request, verifyEmailSchema);
    const tokenHash = sha256Hex(input.token);

    const record = await prisma.verification.findFirst({
      where: {
        value: tokenHash,
        identifier: { startsWith: "verify-email:" }
      }
    });

    if (!record || record.expiresAt < new Date()) {
      throw new DomainError(
        "VALIDATION_ERROR",
        "This verification link is invalid or has expired.",
        400
      );
    }

    const userId = record.identifier.replace("verify-email:", "");

    await withTransaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { emailVerified: true }
      });
      // Single-use token: delete all verify-email tokens for this user
      await tx.verification.deleteMany({
        where: { identifier: `verify-email:${userId}` }
      });
    });

    await recordAuditLog({
      actorUserId: userId,
      action: "auth.email_verified",
      objectType: "user",
      objectId: userId,
      correlationId: requestId
    });

    return NextResponse.json(
      { verified: true, message: "Email verified successfully. You may now sign in.", requestId },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
