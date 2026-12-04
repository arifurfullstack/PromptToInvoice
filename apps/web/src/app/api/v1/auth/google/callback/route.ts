import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { normalizeEmail } from "@prompttoinvoice/domain";
import { createSession } from "@/lib/server/session";
import { getClientIp } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("pti_oauth_state")?.value;
  cookieStore.delete("pti_oauth_state");

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_state_mismatch`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/v1/auth/google/callback`,
        grant_type: "authorization_code"
      })
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?error=oauth_token_exchange_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${appUrl}/login?error=oauth_missing_token`);
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?error=oauth_userinfo_failed`);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.sub || !profile.email || !profile.email_verified) {
      return NextResponse.redirect(`${appUrl}/login?error=oauth_unverified_email`);
    }

    const normalized = normalizeEmail(profile.email);
    const existingOauth = await prisma.account.findUnique({
      where: { providerId_accountId: { providerId: "google", accountId: profile.sub } },
      include: { user: true }
    });

    let userId: string;
    if (existingOauth) {
      userId = existingOauth.userId;
    } else {
      // Prevent unsafe auto-merging if an unverified or password-only account already exists
      const existingEmailUser = await prisma.user.findUnique({
        where: { normalizedEmail: normalized }
      });
      if (existingEmailUser) {
        return NextResponse.redirect(`${appUrl}/login?error=account_exists_link_required`);
      }

      const created = await withTransaction(async (tx) => {
        const u = await tx.user.create({
          data: {
            email: profile.email!,
            normalizedEmail: normalized,
            name: profile.name || profile.email!.split("@")[0] || "User",
            emailVerified: true,
            image: profile.picture ?? null,
            status: "ACTIVE"
          }
        });
        await tx.account.create({
          data: {
            userId: u.id,
            accountId: profile.sub!,
            providerId: "google"
          }
        });
        await tx.userPreference.create({
          data: { userId: u.id, locale: "en-US", timezone: "UTC" }
        });
        return u;
      });
      userId = created.id;
    }

    const session = await createSession(userId, {
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent")
    });

    await recordAuditLog({
      actorUserId: userId,
      action: "auth.google_login",
      objectType: "session",
      objectId: session.sessionId
    });

    return NextResponse.redirect(`${appUrl}/select-workspace`);
  } catch {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_failed`);
  }
}
