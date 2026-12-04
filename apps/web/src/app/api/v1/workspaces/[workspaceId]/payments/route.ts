import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { handleApiError } from "@/lib/server/http";
import { requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);

    const payments = await prisma.payment.findMany({
      where: { workspaceId },
      include: {
        allocations: {
          include: {
            invoice: { select: { id: true, number: true, client: { select: { displayName: true } } } }
          }
        }
      },
      orderBy: { occurredAt: "desc" },
      take: 100
    });

    return NextResponse.json({ payments, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
