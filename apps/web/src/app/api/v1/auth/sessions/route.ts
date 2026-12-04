import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { requireAuth } from "@/lib/server/session";
import { handleApiError } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireAuth();
    const sessions = await prisma.session.findMany({
      where: { userId: ctx.user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(
      {
        sessions: sessions.map((s) => ({
          id: s.id,
          ipAddress: s.ipAddress,
          userAgent: s.userAgent,
          createdAt: s.createdAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
          isCurrent: s.id === ctx.session.id
        })),
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireAuth();
    const url = new URL(request.url);
    const sessionId = url.searchParams.get("sessionId");
    const revokeAllOthers = url.searchParams.get("allOthers") === "true";

    if (revokeAllOthers) {
      const deleted = await prisma.session.deleteMany({
        where: {
          userId: ctx.user.id,
          id: { not: ctx.session.id }
        }
      });
      await recordAuditLog({
        actorUserId: ctx.user.id,
        action: "auth.sessions_revoked_all_others",
        objectType: "user",
        objectId: ctx.user.id,
        after: { revokedCount: deleted.count },
        correlationId: requestId
      });
      return NextResponse.json({ revokedCount: deleted.count, requestId }, { status: 200 });
    }

    if (sessionId) {
      const deleted = await prisma.session.deleteMany({
        where: { id: sessionId, userId: ctx.user.id }
      });
      await recordAuditLog({
        actorUserId: ctx.user.id,
        action: "auth.session_revoked",
        objectType: "session",
        objectId: sessionId,
        correlationId: requestId
      });
      return NextResponse.json({ revokedCount: deleted.count, requestId }, { status: 200 });
    }

    return NextResponse.json({ revokedCount: 0, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
