import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { createWorkspaceSchema } from "@prompttoinvoice/domain";
import { requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import {
  assignStarterSubscription,
  getWorkspaceEntitlements,
  recordAuditLog,
  slugifyWorkspaceName
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const memberships = await prisma.membership.findMany({
      where: { userId: auth.user.id, status: "ACTIVE" },
      include: { workspace: true },
      orderBy: { createdAt: "asc" }
    });

    const active = memberships.filter((m) => m.workspace.status !== "ARCHIVED");
    const items = await Promise.all(
      active.map(async (m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        role: m.role,
        defaultCurrency: m.workspace.defaultCurrency,
        timezone: m.workspace.timezone,
        onboardingCompleted: m.workspace.onboardingCompleted,
        entitlements: await getWorkspaceEntitlements(m.workspace.id)
      }))
    );

    return NextResponse.json({ workspaces: items, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const input = await parseJsonBody(request, createWorkspaceSchema);

    const workspace = await withTransaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name: input.name,
          slug: slugifyWorkspaceName(input.name),
          ownerUserId: auth.user.id,
          defaultCurrency: input.defaultCurrency,
          timezone: input.timezone,
          locale: input.locale,
          onboardingCompleted: false,
          onboardingStep: 1
        }
      });

      await tx.membership.create({
        data: {
          workspaceId: ws.id,
          userId: auth.user.id,
          role: "OWNER",
          status: "ACTIVE"
        }
      });

      await assignStarterSubscription(tx, ws.id);
      return ws;
    });

    await recordAuditLog({
      workspaceId: workspace.id,
      actorUserId: auth.user.id,
      action: "workspace.created",
      objectType: "workspace",
      objectId: workspace.id,
      after: { name: workspace.name, defaultCurrency: workspace.defaultCurrency },
      correlationId: requestId
    });

    return NextResponse.json({ workspace, requestId }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
