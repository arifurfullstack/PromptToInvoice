import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { clearSessionCookies, getCurrentSession } from "@/lib/server/session";
import { recordAuditLog } from "@/lib/server/tenant";
import { handleApiError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await getCurrentSession();
    if (ctx) {
      await prisma.session.deleteMany({ where: { id: ctx.session.id } });
      await recordAuditLog({
        actorUserId: ctx.user.id,
        action: "auth.logout",
        objectType: "session",
        objectId: ctx.session.id,
        correlationId: requestId
      });
    }
    await clearSessionCookies();
    return NextResponse.json({ loggedOut: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
