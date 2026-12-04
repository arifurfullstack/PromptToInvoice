import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import {
  DomainError,
  generateSecureToken,
  hashPassword,
  normalizeEmail,
  registerSchema,
  sha256Hex
} from "@prompttoinvoice/domain";
import { logStructured } from "@prompttoinvoice/config";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "auth:register", 10, 15 * 60 * 1000);
    const input = await parseJsonBody(request, registerSchema);
    const normalized = normalizeEmail(input.email);

    const existing = await prisma.user.findUnique({
      where: { normalizedEmail: normalized }
    });
    if (existing) {
      throw new DomainError(
        "CONFLICT",
        "An account with this email already exists. Please sign in or reset your password.",
        409
      );
    }

    const passwordHash = await hashPassword(input.password);
    const rawVerifyToken = generateSecureToken(32);
    const tokenHash = sha256Hex(rawVerifyToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await withTransaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: input.email.trim(),
          normalizedEmail: normalized,
          name: input.name,
          emailVerified: false,
          status: "ACTIVE"
        }
      });

      await tx.account.create({
        data: {
          userId: created.id,
          accountId: created.id,
          providerId: "credential",
          password: passwordHash
        }
      });

      await tx.userPreference.create({
        data: { userId: created.id, locale: "en-US", timezone: "UTC" }
      });

      await tx.legalAcceptance.createMany({
        data: [
          { userId: created.id, documentType: "TERMS", documentVersion: "1.0.0" },
          { userId: created.id, documentType: "PRIVACY", documentVersion: "1.0.0" }
        ]
      });

      await tx.verification.create({
        data: {
          identifier: `verify-email:${created.id}`,
          value: tokenHash,
          expiresAt
        }
      });

      return created;
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "auth.register",
      objectType: "user",
      objectId: user.id,
      after: { status: user.status, emailVerified: false },
      correlationId: requestId
    });

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const verificationUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;

    if (!process.env.RESEND_API_KEY) {
      logStructured("warn", "RESEND_API_KEY not configured; email verification link not dispatched externally", {
        userId: user.id,
        requestId
      });
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified
        },
        message: "Account created. Please verify your email address to continue.",
        ...(process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
          ? { devVerificationUrl: verificationUrl, devVerificationToken: rawVerifyToken }
          : {}),
        requestId
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
