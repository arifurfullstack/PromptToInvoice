import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifyStripeSignature(rawBody: string, sigHeader: string, secret: string): boolean {
  const parts = Object.fromEntries(sigHeader.split(",").map((p) => p.split("=")));
  const timestamp = parts.t;
  const expectedSig = parts.v1;
  if (!timestamp || !expectedSig) return false;
  const computed = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_BILLING_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: { code: "SERVICE_UNAVAILABLE", message: "Webhook secret not configured." } },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature") ?? "";
  if (!verifyStripeSignature(rawBody, sig, secret)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Invalid webhook signature." } },
      { status: 400 }
    );
  }

  let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Malformed JSON." } }, { status: 400 });
  }

  if (!event.id || !event.type) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Missing event fields." } }, { status: 400 });
  }

  // Idempotent event deduplication (SUB-03)
  const existing = await prisma.webhookEvent.findUnique({
    where: {
      provider_accountScope_externalEventId: {
        provider: "stripe_billing",
        accountScope: "PLATFORM",
        externalEventId: event.id
      }
    }
  });
  if (existing) {
    return NextResponse.json({ received: true, duplicate: true }, { status: 200 });
  }

  await prisma.webhookEvent.create({
    data: {
      provider: "stripe_billing",
      accountScope: "PLATFORM",
      externalEventId: event.id,
      eventType: event.type,
      status: "PROCESSED",
      processedAt: new Date()
    }
  });

  return NextResponse.json({ received: true }, { status: 200 });
}
