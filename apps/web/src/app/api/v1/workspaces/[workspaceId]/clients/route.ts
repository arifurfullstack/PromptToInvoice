import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { clientCreateSchema, normalizeEmail } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, "clients.read");
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const status = url.searchParams.get("status") === "ARCHIVED" ? "ARCHIVED" : "ACTIVE";

    const clients = await prisma.clientRecord.findMany({
      where: {
        workspaceId,
        status,
        ...(q
          ? {
              OR: [
                { normalizedName: { contains: q } },
                { normalizedEmail: { contains: q } }
              ]
            }
          : {})
      },
      include: { _count: { select: { invoices: true } } },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return NextResponse.json({ clients, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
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
    const ctx = await requireWorkspaceAccess(workspaceId, "clients.write");
    const input = await parseJsonBody(request, clientCreateSchema);

    const normalizedEmail = normalizeEmail(input.email);
    const normalizedName = input.displayName.trim().toLowerCase();

    const possibleDuplicates = await prisma.clientRecord.findMany({
      where: {
        workspaceId,
        status: "ACTIVE",
        OR: [{ normalizedEmail }, { normalizedName }]
      },
      select: { id: true, displayName: true, email: true }
    });

    const client = await prisma.clientRecord.create({
      data: {
        workspaceId,
        clientType: input.clientType,
        legalName: input.legalName,
        displayName: input.displayName,
        normalizedName,
        email: input.email.trim(),
        normalizedEmail,
        phone: input.phone || null,
        taxId: input.taxId || null,
        countryCode: input.countryCode || null,
        region: input.region || null,
        streetAddress: input.streetAddress || null,
        city: input.city || null,
        postalCode: input.postalCode || null,
        defaultCurrency: input.defaultCurrency,
        paymentTerms: input.paymentTerms ?? null,
        internalNotes: input.internalNotes || null,
        tags: input.tags ?? []
      }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "client.created",
      objectType: "client_record",
      objectId: client.id,
      after: { displayName: client.displayName, defaultCurrency: client.defaultCurrency },
      correlationId: requestId
    });

    return NextResponse.json(
      {
        client,
        duplicateSuggestions: possibleDuplicates,
        requestId
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
