import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, generateSecureToken, sha256Hex } from "@prompttoinvoice/domain";
import { handleApiError, parseJsonBody } from "@/lib/server/http";
import { recordAuditLog, requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createKeySchema = z.object({
  name: z.string().trim().min(2, "Key name is required").max(80),
  scopes: z.array(z.enum(["invoices:read", "invoices:write", "clients:read", "clients:write", "reports:read"])).min(1)
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    await requireWorkspaceAccess(workspaceId, "workspace.manage");
    const keys = await prisma.apiKey.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        scopes: true,
        lastUsedAt: true,
        revokedAt: true,
        createdAt: true
      }
    });
    return NextResponse.json({ keys, requestId }, { status: 200, headers: { "Cache-Control": "no-store" } });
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
    const ctx = await requireWorkspaceAccess(workspaceId, "workspace.manage");
    const input = await parseJsonBody(request, createKeySchema);

    const rawSecret = `pti_${generateSecureToken(28)}`;
    const keyPrefix = rawSecret.slice(0, 12);
    const keyHash = sha256Hex(rawSecret);

    const key = await prisma.apiKey.create({
      data: {
        workspaceId,
        name: input.name,
        keyPrefix,
        keyHash,
        scopes: input.scopes,
        createdById: ctx.user.id
      },
      select: { id: true, name: true, keyPrefix: true, scopes: true, createdAt: true }
    });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "api_key.created",
      objectType: "api_key",
      objectId: key.id,
      after: { name: key.name, scopes: key.scopes },
      correlationId: requestId
    });

    return NextResponse.json(
      {
        key,
        plaintextKeyOnce: rawSecret,
        message: "Store this API key securely now; it will never be shown again.",
        requestId
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const ctx = await requireWorkspaceAccess(workspaceId, "workspace.manage");
    const keyId = new URL(request.url).searchParams.get("keyId");
    if (!keyId) throw new DomainError("VALIDATION_ERROR", "keyId is required.", 400);

    const existing = await prisma.apiKey.findFirst({ where: { id: keyId, workspaceId } });
    if (!existing) throw new DomainError("NOT_FOUND", "API key not found.", 404);

    await prisma.apiKey.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });

    await recordAuditLog({
      workspaceId,
      actorUserId: ctx.user.id,
      action: "api_key.revoked",
      objectType: "api_key",
      objectId: existing.id,
      correlationId: requestId
    });

    return NextResponse.json({ revoked: true, requestId }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
