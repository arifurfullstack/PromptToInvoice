import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { updateProfileSchema } from "@prompttoinvoice/domain";
import { getCurrentSession, requireAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await getCurrentSession();
    if (!ctx) {
      return NextResponse.json({ authenticated: false, user: null, requestId }, { status: 200 });
    }

    const [memberships, preference] = await Promise.all([
      prisma.membership.findMany({
        where: { userId: ctx.user.id, status: "ACTIVE" },
        include: { workspace: true },
        orderBy: { createdAt: "asc" }
      }),
      prisma.userPreference.findUnique({ where: { userId: ctx.user.id } })
    ]);

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          ...ctx.user,
          locale: preference?.locale ?? "en-US",
          timezone: preference?.timezone ?? "UTC"
        },
        staff: ctx.staff,
        workspaces: memberships
          .filter((m) => m.workspace.status !== "ARCHIVED")
          .map((m) => ({
            id: m.workspace.id,
            name: m.workspace.name,
            slug: m.workspace.slug,
            role: m.role,
            defaultCurrency: m.workspace.defaultCurrency,
            onboardingCompleted: m.workspace.onboardingCompleted
          })),
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireAuth();
    const input = await parseJsonBody(request, updateProfileSchema);

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { name: input.name }
    });

    await prisma.userPreference.upsert({
      where: { userId: ctx.user.id },
      update: { locale: input.locale, timezone: input.timezone },
      create: { userId: ctx.user.id, locale: input.locale, timezone: input.timezone }
    });

    await recordAuditLog({
      actorUserId: ctx.user.id,
      action: "user.profile_updated",
      objectType: "user",
      objectId: ctx.user.id,
      after: { name: input.name, locale: input.locale, timezone: input.timezone },
      correlationId: requestId
    });

    return NextResponse.json({ updated: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
