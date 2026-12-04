import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  DomainError,
  loginSchema,
  normalizeEmail,
  verifyPassword
} from "@prompttoinvoice/domain";
import { enforceRateLimit, getClientIp, handleApiError, parseJsonBody } from "@/lib/server/http";
import { createMfaChallenge, createSession } from "@/lib/server/session";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:login", 15, 15 * 60 * 1000);
    const input = await parseJsonBody(request, loginSchema);
    const normalized = normalizeEmail(input.email);

    const user = await prisma.user.findUnique({
      where: { normalizedEmail: normalized },
      include: {
        accounts: { where: { providerId: "credential" }, take: 1 },
        memberships: {
          where: { status: "ACTIVE" },
          include: { workspace: true }
        },
        staffMembership: {
          where: { isActive: true },
          include: { role: true }
        }
      }
    });

    const credential = user?.accounts[0];
    if (!user || !credential?.password) {
      throw new DomainError("UNAUTHENTICATED", "Invalid email or password.", 401);
    }

    const valid = await verifyPassword(input.password, credential.password);
    if (!valid) {
      throw new DomainError("UNAUTHENTICATED", "Invalid email or password.", 401);
    }

    if (user.status !== "ACTIVE") {
      throw new DomainError("FORBIDDEN", "This account is currently suspended or inactive.", 403);
    }

    if (!user.emailVerified) {
      throw new DomainError(
        "FORBIDDEN",
        "Please verify your email address before signing in.",
        403
      );
    }

    if (user.mfaEnabled && user.mfaSecretEnc) {
      await createMfaChallenge(user.id);
      return NextResponse.json(
        {
          mfaRequired: true,
          message: "Enter your 6-digit authenticator code to finish signing in.",
          requestId
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const session = await createSession(user.id, {
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent")
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "auth.login",
      objectType: "session",
      objectId: session.sessionId,
      correlationId: requestId
    });

    const workspaces = user.memberships
      .filter((m) => m.workspace.status !== "ARCHIVED")
      .map((m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        role: m.role,
        onboardingCompleted: m.workspace.onboardingCompleted
      }));

    return NextResponse.json(
      {
        mfaRequired: false,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          mfaEnabled: user.mfaEnabled
        },
        workspaces,
        staffRole: user.staffMembership?.role.key ?? null,
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
