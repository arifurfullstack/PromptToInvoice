import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  decryptSecret,
  DomainError,
  mfaVerifySchema,
  sha256Hex,
  verifyTotpCode
} from "@prompttoinvoice/domain";
import { enforceRateLimit, getClientIp, handleApiError, parseJsonBody } from "@/lib/server/http";
import { createSession, getAuthSecret, MFA_CHALLENGE_COOKIE } from "@/lib/server/session";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:mfa-verify", 10, 15 * 60 * 1000);
    const input = await parseJsonBody(request, mfaVerifySchema);

    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(MFA_CHALLENGE_COOKIE)?.value;
    if (!rawCookie || !rawCookie.includes(".")) {
      throw new DomainError("UNAUTHENTICATED", "MFA challenge expired. Please sign in again.", 401);
    }

    const [userId, rawToken] = rawCookie.split(".");
    if (!userId || !rawToken) {
      throw new DomainError("UNAUTHENTICATED", "Invalid MFA challenge.", 401);
    }

    const challenge = await prisma.verification.findFirst({
      where: {
        identifier: `mfa:${userId}`,
        value: sha256Hex(rawToken),
        expiresAt: { gt: new Date() }
      }
    });

    if (!challenge) {
      throw new DomainError("UNAUTHENTICATED", "MFA challenge expired. Please sign in again.", 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: { where: { status: "ACTIVE" }, include: { workspace: true } },
        staffMembership: { where: { isActive: true }, include: { role: true } }
      }
    });

    if (!user || !user.mfaSecretEnc || user.status !== "ACTIVE") {
      throw new DomainError("UNAUTHENTICATED", "Unable to verify MFA.", 401);
    }

    const secret = decryptSecret(user.mfaSecretEnc, getAuthSecret());
    let verified = verifyTotpCode(secret, input.code);

    if (!verified) {
      // Check single-use backup code
      const codeHash = sha256Hex(input.code.trim().toUpperCase());
      const idx = user.mfaBackupCodes.indexOf(codeHash);
      if (idx !== -1) {
        verified = true;
        const remaining = user.mfaBackupCodes.filter((_, i) => i !== idx);
        await prisma.user.update({
          where: { id: user.id },
          data: { mfaBackupCodes: remaining }
        });
      }
    }

    if (!verified) {
      throw new DomainError("UNAUTHENTICATED", "Invalid authenticator or backup code.", 401);
    }

    await prisma.verification.deleteMany({ where: { identifier: `mfa:${userId}` } });
    cookieStore.delete(MFA_CHALLENGE_COOKIE);

    const session = await createSession(user.id, {
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent")
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "auth.mfa_login_verified",
      objectType: "session",
      objectId: session.sessionId,
      correlationId: requestId
    });

    return NextResponse.json(
      {
        verified: true,
        workspaces: user.memberships
          .filter((m) => m.workspace.status !== "ARCHIVED")
          .map((m) => ({
            id: m.workspace.id,
            name: m.workspace.name,
            role: m.role,
            onboardingCompleted: m.workspace.onboardingCompleted
          })),
        staffRole: user.staffMembership?.role.key ?? null,
        requestId
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
