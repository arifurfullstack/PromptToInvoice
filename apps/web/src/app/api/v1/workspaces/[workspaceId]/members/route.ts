import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  canManageWorkspaceRole,
  DomainError,
  generateSecureToken,
  inviteMemberSchema,
  normalizeEmail,
  sha256Hex
} from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import {
  getWorkspaceEntitlements,
  recordAuditLog,
  requireWorkspaceAccess
} from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId);

    const [members, invitations, entitlements] = await Promise.all([
      prisma.membership.findMany({
        where: { workspaceId },
        include: {
          user: { select: { id: true, name: true, email: true, status: true, lastLoginAt: true } }
        },
        orderBy: { createdAt: "asc" }
      }),
      prisma.invitation.findMany({
        where: { workspaceId, status: "PENDING" },
        orderBy: { createdAt: "desc" }
      }),
      getWorkspaceEntitlements(workspaceId)
    ]);

    return NextResponse.json(
      {
        currentUserRole: ctx.membership.role,
        members: members.map((m) => ({
          id: m.id,
          userId: m.userId,
          role: m.role,
          status: m.status,
          name: m.user.name,
          email: m.user.email,
          createdAt: m.createdAt.toISOString()
        })),
        invitations: invitations.map((inv) => ({
          id: inv.id,
          email: inv.email,
          role: inv.role,
          status: inv.status,
          expiresAt: inv.expiresAt.toISOString(),
          createdAt: inv.createdAt.toISOString()
        })),
        seats: entitlements.seats,
        planName: entitlements.planName,
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "members.manage");
    const input = await parseJsonBody(request, inviteMemberSchema);

    if (!canManageWorkspaceRole(ctx.membership.role, input.role)) {
      throw new DomainError("FORBIDDEN", "You cannot invite a member with equal or higher authority.", 403);
    }

    const entitlements = await getWorkspaceEntitlements(workspaceId);
    if (
      !entitlements.seats.isUnlimited &&
      entitlements.seats.limit !== null &&
      entitlements.seats.used >= entitlements.seats.limit
    ) {
      throw new DomainError(
        "QUOTA_EXCEEDED",
        `Your ${entitlements.planName} plan includes ${entitlements.seats.limit} active seat(s). Upgrade your plan to invite additional team members.`,
        429
      );
    }

    const normalized = normalizeEmail(input.email);
    const existingMember = await prisma.membership.findFirst({
      where: {
        workspaceId,
        status: "ACTIVE",
        user: { normalizedEmail: normalized }
      }
    });
    if (existingMember) {
      throw new DomainError("CONFLICT", "This user is already an active member of this workspace.", 409);
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await prisma.invitation.create({
      data: {
        workspaceId,
        email: normalized,
        role: input.role,
        tokenHash,
        status: "PENDING",
        invitedById: ctx.user.id,
        expiresAt
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "team.invitation_created",
      objectType: "invitation",
      objectId: invitation.id,
      after: { role: invitation.role, expiresAt: invitation.expiresAt.toISOString() },
      correlationId: requestId
    });

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const inviteUrl = `${appUrl}/invite/${encodeURIComponent(rawToken)}`;

    return NextResponse.json(
      {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt.toISOString()
        },
        ...(process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY
          ? { devInviteUrl: inviteUrl, devInviteToken: rawToken }
          : {}),
        requestId
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
