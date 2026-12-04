import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  forgotPasswordSchema,
  generateSecureToken,
  normalizeEmail,
  sha256Hex
} from "@prompttoinvoice/domain";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:resend-verify", 5, 15 * 60 * 1000);
    const input = await parseJsonBody(request, forgotPasswordSchema);
    const normalized = normalizeEmail(input.email);

    const user = await prisma.user.findUnique({
      where: { normalizedEmail: normalized }
    });

    let devVerificationUrl: string | undefined;
    if (user && user.status === "ACTIVE" && !user.emailVerified) {
      const rawToken = generateSecureToken(32);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await prisma.verification.deleteMany({
        where: { identifier: `verify-email:${user.id}` }
      });

      await prisma.verification.create({
        data: {
          identifier: `verify-email:${user.id}`,
          value: tokenHash,
          expiresAt
        }
      });

      const appUrl = process.env.APP_URL || "http://localhost:3000";
      if (process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY) {
        devVerificationUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
      }
    }

    return NextResponse.json(
      {
        message: "If an unverified account exists for that email, a fresh verification link has been prepared.",
        ...(devVerificationUrl ? { devVerificationUrl } : {}),
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
