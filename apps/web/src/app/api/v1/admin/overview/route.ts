import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { requireStaffAccess } from "@/lib/server/tenant";
import { handleApiError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const staffCtx = await requireStaffAccess("admin.overview.read");

    const [totalUsers, verifiedUsers, totalWorkspaces, activeSubscriptions, recentAudits, staffMembers] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { emailVerified: true } }),
        prisma.workspace.count({ where: { status: "ACTIVE" } }),
        prisma.subscription.count({ where: { status: "ACTIVE" } }),
        prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 15,
          select: {
            id: true,
            action: true,
            objectType: true,
            actorType: true,
            createdAt: true
          }
        }),
        prisma.staffMember.findMany({
          where: { isActive: true },
          include: {
            user: { select: { name: true, email: true, mfaEnabled: true } },
            role: { select: { key: true, name: true } }
          }
        })
      ]);

    return NextResponse.json(
      {
        staff: staffCtx.staff,
        metrics: {
          totalUsers,
          verifiedUsers,
          totalWorkspaces,
          activeSubscriptions
        },
        recentAudits: recentAudits.map((a) => ({
          ...a,
          createdAt: a.createdAt.toISOString()
        })),
        staffMembers: staffMembers.map((s) => ({
          id: s.id,
          name: s.user.name,
          roleKey: s.role.key,
          roleName: s.role.name,
          mfaEnabled: s.user.mfaEnabled
        })),
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
