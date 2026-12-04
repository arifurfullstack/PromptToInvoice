import { cookies } from "next/headers";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, generateSecureToken, sha256Hex } from "@prompttoinvoice/domain";

export const SESSION_COOKIE_NAME = "pti_session";
export const MFA_CHALLENGE_COOKIE = "pti_mfa_challenge";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MFA_CHALLENGE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface AuthenticatedContext {
  user: {
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
    status: string;
    mfaEnabled: boolean;
    createdAt: Date;
  };
  session: {
    id: string;
    expiresAt: Date;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: Date;
  };
  staff: {
    id: string;
    roleKey: "SUPER_ADMIN" | "BILLING_ADMIN" | "SUPPORT" | "SALES_ADMIN" | "SECURITY_OPS" | "AUDITOR";
    roleName: string;
    mfaRequired: boolean;
  } | null;
}

export function getAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new DomainError("INTERNAL_ERROR", "Authentication secret is not configured", 500);
    }
    return "dev-only-change-before-production-32chars-min-placeholder";
  }
  return secret;
}

export async function createSession(
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): Promise<{ sessionId: string; rawToken: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await prisma.session.create({
    data: {
      userId,
      token: tokenHash,
      expiresAt,
      ipAddress: meta?.ipAddress ?? null,
      userAgent: meta?.userAgent?.slice(0, 255) ?? null
    }
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() }
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });

  return { sessionId: session.id, rawToken, expiresAt };
}

export async function createMfaChallenge(userId: string): Promise<string> {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + MFA_CHALLENGE_TTL_MS);

  await prisma.verification.create({
    data: {
      identifier: `mfa:${userId}`,
      value: tokenHash,
      expiresAt
    }
  });

  const cookieStore = await cookies();
  cookieStore.set(MFA_CHALLENGE_COOKIE, `${userId}.${rawToken}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });

  return rawToken;
}

export async function clearSessionCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(MFA_CHALLENGE_COOKIE);
}

export async function getCurrentSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const session = await prisma.session.findUnique({
    where: { token: tokenHash },
    include: {
      user: {
        include: {
          staffMembership: {
            include: { role: true }
          }
        }
      }
    }
  });

  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  if (session.user.status !== "ACTIVE") {
    return null;
  }

  const staffRec =
    session.user.staffMembership && session.user.staffMembership.isActive
      ? {
          id: session.user.staffMembership.id,
          roleKey: session.user.staffMembership.role.key,
          roleName: session.user.staffMembership.role.name,
          mfaRequired: session.user.staffMembership.mfaRequired
        }
      : null;

  return {
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      emailVerified: session.user.emailVerified,
      status: session.user.status,
      mfaEnabled: session.user.mfaEnabled,
      createdAt: session.user.createdAt
    },
    session: {
      id: session.id,
      expiresAt: session.expiresAt,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      createdAt: session.createdAt
    },
    staff: staffRec
  };
}

export async function requireAuth(): Promise<AuthenticatedContext> {
  const ctx = await getCurrentSession();
  if (!ctx) {
    throw new DomainError("UNAUTHENTICATED", "Authentication required.", 401);
  }
  return ctx;
}

export async function requireVerifiedAuth(): Promise<AuthenticatedContext> {
  const ctx = await requireAuth();
  if (!ctx.user.emailVerified) {
    throw new DomainError(
      "FORBIDDEN",
      "Please verify your email address before accessing workspace resources.",
      403
    );
  }
  return ctx;
}
