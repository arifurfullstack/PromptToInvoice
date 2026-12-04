import { NextResponse } from "next/server";
import { prisma, withTransaction } from "@prompttoinvoice/db";
import { DomainError, normalizeEmail, sha256Hex } from "@prompttoinvoice/domain";
import { requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { token } = await context.params;
    const inv = await prisma.invitation.findUnique({
      where: { tokenHash: sha256Hex(token) },
      include: { workspace: { select: { id: true, name: true } } }
    });

    if (!inv || inv.status !== "PENDING" || inv.expiresAt < new Date()) {
      throw new DomainError("NOT_FOUND", "Invitation is invalid, expired, or already used.", 404);
    }

    return NextResponse.json(
      {
        invitation: {
          workspaceName: inv.workspace.name,
          role: inv.role,
          expiresAt: inv.expiresAt.toISOString()
        },
        requestId
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const auth = await requireVerifiedAuth();
    const { token } = await context.params;
    const tokenHash = sha256Hex(token);

    const inv = await prisma.invitation.findUnique({
      where: { tokenHash },
      include: { workspace: true }
    });

    if (!inv || inv.status !== "PENDING" || inv.expiresAt < new Date()) {
      throw new DomainError("VALIDATION_ERROR", "Invitation is invalid, expired, or already used.", 400);
    }

    if (normalizeEmail(auth.user.email) !== normalizeEmail(inv.email)) {
      throw new DomainError(
        "FORBIDDEN",
        "This invitation was sent to a different email address. Sign in with the invited account.",
        403
      );
    }

    const membership = await withTransaction(async (tx) => {
      const m = await tx.membership.upsert({
        where: {
          workspaceId_userId: { workspaceId: inv.workspaceId, userId: auth.user.id }
        },
        update: { role: inv.role, status: "ACTIVE" },
        create: {
          workspaceId: inv.workspaceId,
          userId: auth.user.id,
          role: inv.role,
          status: "ACTIVE"
        }
      });

      await tx.invitation.update({
        where: { id: inv.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() }
      });

      return m;
    });

    await recordAuditLog({
      workspaceId: inv.workspaceId,
      actorUserId: auth.user.id,
      action: "team.invitation_accepted",
      objectType: "membership",
      objectId: membership.id,
      after: { role: membership.role },
      correlationId: requestId
    });

    return NextResponse.json(
      { accepted: true, workspaceId: inv.workspaceId, role: membership.role, requestId },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
