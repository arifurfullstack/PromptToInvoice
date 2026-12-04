import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  forgotPasswordSchema,
  generateSecureToken,
  normalizeEmail,
  sha256Hex
} from "@prompttoinvoice/domain";
import { logStructured } from "@prompttoinvoice/config";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:forgot-password", 8, 15 * 60 * 1000);
    const input = await parseJsonBody(request, forgotPasswordSchema);
    const normalized = normalizeEmail(input.email);

    const user = await prisma.user.findUnique({
      where: { normalizedEmail: normalized }
    });

    let devResetUrl: string | undefined;
    let devResetToken: string | undefined;

    if (user && user.status === "ACTIVE") {
      const rawToken = generateSecureToken(32);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.verification.deleteMany({
        where: { identifier: `reset-password:${user.id}` }
      });

      await prisma.verification.create({
        data: {
          identifier: `reset-password:${user.id}`,
          value: tokenHash,
          expiresAt
        }
      });

      const appUrl = process.env.APP_URL || "http://localhost:3000";
      if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) {
        devResetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
        devResetToken = rawToken;
        logStructured("warn", "RESEND_API_KEY not configured; password reset link not dispatched externally", {
          userId: user.id,
          requestId
        });
      }
    }

    // Generic message prevents email enumeration
    return NextResponse.json(
      {
        message: "If an account exists for that email, password reset instructions have been prepared.",
        ...(devResetUrl ? { devResetUrl, devResetToken } : {}),
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
