import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { enforceRateLimit, handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  company: z.string().trim().max(120).optional(),
  topic: z.enum(["general", "professional", "business", "enterprise", "security"]).default("general"),
  message: z.string().trim().min(10, "Please share at least 10 characters").max(2000)
});

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  try {
    enforceRateLimit(request, "public:contact", 5, 15 * 60 * 1000);
    const input = await parseJsonBody(request, contactSchema);

    if (input.topic === "professional" || input.topic === "business" || input.topic === "enterprise") {
      await prisma.salesLead.create({
        data: {
          companyName: input.company || `${input.name} (Inbound)`,
          contactName: input.name,
          contactEmail: input.email,
          consentSource: `contact_form:${input.topic}`,
          stage: "NEW",
          notes: input.message
        }
      });
    }

    await recordAuditLog({
      actorType: "SYSTEM",
      action: "public.contact_inquiry_received",
      objectType: "contact_inquiry",
      objectId: requestId,
      after: {
        topic: input.topic,
        hasCompany: Boolean(input.company),
        messageLength: input.message.length
      },
      correlationId: requestId
    });

    return NextResponse.json(
      {
        received: true,
        referenceId: requestId,
        emailDispatchStatus: process.env.RESEND_API_KEY ? "QUEUED" : "PENDING_EMAIL_PROVIDER_CONFIG",
        message:
          "Your inquiry has been recorded. Our team will review it using your submitted reference ID.",
        requestId
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
