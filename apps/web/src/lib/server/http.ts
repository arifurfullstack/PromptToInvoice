import { NextResponse } from "next/server";
import type { z } from "zod";
import {
  checkRateLimit,
  DomainError,
  formatErrorEnvelope
} from "@prompttoinvoice/domain";

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}

export function enforceRateLimit(
  request: Request,
  action: string,
  limit: number,
  windowMs: number
): void {
  const ip = getClientIp(request);
  const result = checkRateLimit(`${action}:${ip}`, limit, windowMs);
  if (!result.allowed) {
    throw new DomainError(
      "RATE_LIMITED",
      `Too many requests. Please retry in ${result.retryAfterSeconds} seconds.`,
      429
    );
  }
}

export async function parseJsonBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new DomainError("VALIDATION_ERROR", "Invalid JSON payload.", 400);
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") || "_form";
      fieldErrors[path] = [...(fieldErrors[path] ?? []), issue.message];
    }
    throw new DomainError("VALIDATION_ERROR", "Please check the highlighted fields.", 422, fieldErrors);
  }
  return parsed.data;
}

export function handleApiError(error: unknown, requestId: string): NextResponse {
  const formatted = formatErrorEnvelope(error, requestId);
  return NextResponse.json(formatted.body, {
    status: formatted.status,
    headers: { "Cache-Control": "no-store" }
  });
}
