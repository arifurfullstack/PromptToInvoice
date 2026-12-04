import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import {
  buildOtpAuthUri,
  encryptSecret,
  generateBackupCodes,
  generateTotpSecret,
  sha256Hex
} from "@prompttoinvoice/domain";
import { getAuthSecret, requireVerifiedAuth } from "@/lib/server/session";
import { handleApiError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const requestId = crypto.randomUUID();
  try {
    const ctx = await requireVerifiedAuth();
    const secret = generateTotpSecret();
    const otpauthUri = buildOtpAuthUri({
      issuer: "PromptToInvoice",
      accountName: ctx.user.email,
      secret
    });
    const backupCodes = generateBackupCodes(8);
    const encryptedSecret = encryptSecret(secret, getAuthSecret());
    const hashedBackups = backupCodes.map((c) => sha256Hex(c));

    await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        mfaSecretEnc: encryptedSecret,
        mfaBackupCodes: hashedBackups
      }
    });

    return NextResponse.json(
      {
        secret,
        otpauthUri,
        backupCodes,
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
