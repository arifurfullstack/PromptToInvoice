import { z } from "zod";

const nonEmptyOptional = z
  .string()
  .trim()
  .transform((val) => (val === "" ? undefined : val))
  .optional();

export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.string().url().default("http://localhost:3000"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DIRECT_DATABASE_URL: nonEmptyOptional,
    REDIS_URL: nonEmptyOptional,
    BETTER_AUTH_SECRET: nonEmptyOptional,
    BETTER_AUTH_URL: nonEmptyOptional,
    GOOGLE_CLIENT_ID: nonEmptyOptional,
    GOOGLE_CLIENT_SECRET: nonEmptyOptional,
    AI_PROVIDER: z.preprocess(
      (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
      z.enum(["openai", "google"]).optional()
    ),
    OPENAI_API_KEY: nonEmptyOptional,
    GOOGLE_GENERATIVE_AI_API_KEY: nonEmptyOptional,
    STRIPE_SECRET_KEY: nonEmptyOptional,
    STRIPE_BILLING_WEBHOOK_SECRET: nonEmptyOptional,
    STRIPE_CONNECT_WEBHOOK_SECRET: nonEmptyOptional,
    RESEND_API_KEY: nonEmptyOptional,
    EMAIL_FROM: nonEmptyOptional,
    EMAIL_WEBHOOK_SECRET: nonEmptyOptional,
    S3_ENDPOINT: nonEmptyOptional,
    S3_REGION: nonEmptyOptional,
    S3_BUCKET: nonEmptyOptional,
    S3_ACCESS_KEY_ID: nonEmptyOptional,
    S3_SECRET_ACCESS_KEY: nonEmptyOptional,
    SENTRY_DSN: nonEmptyOptional,
    OTEL_EXPORTER_OTLP_ENDPOINT: nonEmptyOptional
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production") {
      if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BETTER_AUTH_SECRET"],
          message: "BETTER_AUTH_SECRET must be at least 32 characters in production"
        });
      }
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function parseServerEnv(raw: Record<string, string | undefined> = process.env): ServerEnv {
  const result = serverEnvSchema.safeParse(raw);
  if (!result.success) {
    const formatted = result.error.issues
      .map((i) => `${i.path.join(".") || "env"}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${formatted}`);
  }
  return result.data;
}

export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv(process.env);
  }
  return cachedEnv;
}

export function resetServerEnvCache(): void {
  cachedEnv = null;
}
