import { NextResponse } from "next/server";
import { checkDatabaseHealth, prisma } from "@prompttoinvoice/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await checkDatabaseHealth();
    const publishedPlans = await prisma.plan.count({
      where: { status: "PUBLISHED", isPublic: true }
    });

    return NextResponse.json(
      {
        status: "ready",
        database: {
          connected: db.ok,
          latencyMs: db.latencyMs,
          publishedPlans
        },
        timestamp: new Date().toISOString()
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" }
      }
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        database: { connected: false },
        timestamp: new Date().toISOString()
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      }
    );
  }
}
