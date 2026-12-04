import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { getWorkspaceEntitlements, requireWorkspaceAccess } from "@/lib/server/tenant";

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
    const [entitlements, subscription, plans] = await Promise.all([
      getWorkspaceEntitlements(workspaceId),
      prisma.subscription.findFirst({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        include: { planVersion: { include: { plan: true } } }
      }),
      prisma.plan.findMany({
        where: { status: "PUBLISHED", isPublic: true },
        orderBy: { sortOrder: "asc" },
        include: {
          versions: {
            where: { status: "PUBLISHED" },
            orderBy: { version: "desc" },
            take: 1,
            include: { prices: { where: { isActive: true, currency: "USD" } } }
          }
        }
      })
    ]);

    return NextResponse.json(
      {
        entitlements,
        subscription: subscription
          ? {
              status: subscription.status,
              planSlug: subscription.planVersion.plan.slug,
              planName: subscription.planVersion.plan.name,
              currentPeriodStart: subscription.currentPeriodStart.toISOString(),
              currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd
            }
          : null,
        stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
        plans,
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const checkoutSchema = z.object({
  planSlug: z.enum(["professional", "business"])
});

export async function POST(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, "billing.manage");
    const input = await parseJsonBody(request, checkoutSchema);

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      throw new DomainError(
        "SERVICE_UNAVAILABLE",
        "Stripe Billing is not configured in this environment. Set STRIPE_SECRET_KEY and STRIPE_BILLING_WEBHOOK_SECRET to enable hosted upgrades.",
        503
      );
    }

    const plan = await prisma.plan.findUnique({
      where: { slug: input.planSlug },
      include: {
        versions: {
          where: { status: "PUBLISHED" },
          orderBy: { version: "desc" },
          take: 1,
          include: { prices: { where: { isActive: true, currency: "USD" } } }
        }
      }
    });

    const price = plan?.versions[0]?.prices[0];
    if (!price?.providerPriceId) {
      throw new DomainError(
        "SERVICE_UNAVAILABLE",
        `Stripe Price ID is not yet mapped for the ${input.planSlug} plan version.`,
        503
      );
    }

    const appUrl = process.env.APP_URL || "http://localhost:3000";
    const body = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": price.providerPriceId,
      "line_items[0][quantity]": "1",
      success_url: `${appUrl}/checkout/success?workspaceId=${encodeURIComponent(workspaceId)}`,
      cancel_url: `${appUrl}/checkout/cancel?workspaceId=${encodeURIComponent(workspaceId)}`,
      "metadata[workspaceId]": workspaceId,
      "metadata[planVersionId]": price.planVersionId
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `checkout:${workspaceId}:${price.planVersionId}:${Date.now()}`
      },
      body
    });

    if (!stripeRes.ok) {
      throw new DomainError("SERVICE_UNAVAILABLE", "Unable to create Stripe Checkout session.", 502);
    }

    const session = (await stripeRes.json()) as { id: string; url: string };
    return NextResponse.json({ checkoutUrl: session.url, sessionId: session.id, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
