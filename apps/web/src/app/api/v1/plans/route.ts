import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { formatErrorEnvelope } from "@prompttoinvoice/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const plans = await prisma.plan.findMany({
      where: { status: "PUBLISHED", isPublic: true },
      orderBy: { sortOrder: "asc" },
      include: {
        versions: {
          where: { status: "PUBLISHED" },
          orderBy: { version: "desc" },
          take: 1,
          include: {
            prices: {
              where: { isActive: true },
              orderBy: { currency: "asc" }
            },
            entitlements: {
              orderBy: { featureKey: "asc" }
            }
          }
        }
      }
    });

    const payload = plans.map((plan) => {
      const latest = plan.versions[0];
      return {
        id: plan.id,
        slug: plan.slug,
        name: plan.name,
        description: plan.description,
        version: latest?.version ?? null,
        prices: (latest?.prices ?? []).map((p) => ({
          id: p.id,
          currency: p.currency,
          interval: p.interval,
          unitAmountCents: p.unitAmountCents
        })),
        entitlements: (latest?.entitlements ?? []).map((e) => ({
          featureKey: e.featureKey,
          limitValue: e.limitValue,
          isUnlimited: e.isUnlimited,
          isEnabled: e.isEnabled,
          resetPolicy: e.resetPolicy
        }))
      };
    });

    return NextResponse.json(
      { plans: payload, requestId },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const formatted = formatErrorEnvelope(error, requestId);
    return NextResponse.json(formatted.body, { status: formatted.status });
  }
}
