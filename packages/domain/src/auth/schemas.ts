import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[0-9]/, "Password must include a number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: passwordSchema,
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Terms of Service and Privacy Policy" })
  })
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16, "Verification token is required")
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address")
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Reset token is required"),
  password: passwordSchema
});

export const mfaVerifySchema = z.object({
  code: z.string().trim().min(6, "Enter a 6-digit code or backup code").max(16)
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name is required").max(100),
  defaultCurrency: z.enum(["USD", "EUR"]).default("USD"),
  timezone: z.string().trim().min(2).max(64).default("UTC"),
  locale: z.string().trim().min(2).max(16).default("en-US")
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  defaultCurrency: z.enum(["USD", "EUR"]).optional(),
  timezone: z.string().trim().min(2).max(64).optional(),
  locale: z.string().trim().min(2).max(16).optional()
});

export const onboardingBusinessSchema = z.object({
  workspaceName: z.string().trim().min(2, "Workspace name is required").max(100),
  legalName: z.string().trim().min(2, "Legal business name is required").max(160),
  displayName: z.string().trim().min(2, "Display name is required").max(120),
  countryCode: z.string().trim().length(2, "Use a 2-letter ISO country code").toUpperCase(),
  contactEmail: z.string().trim().email("Valid business contact email is required"),
  streetAddress: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(32).optional(),
  taxId: z.string().trim().max(64).optional(),
  defaultCurrency: z.enum(["USD", "EUR"]).default("USD"),
  timezone: z.string().trim().min(2).max(64).default("UTC"),
  defaultTaxMode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  defaultPaymentTerms: z.coerce.number().int().min(0).max(365).default(30),
  invoiceSeries: z.string().trim().min(1).max(12).regex(/^[A-Z0-9-]+$/i, "Letters, numbers, and hyphens only").default("INV")
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  role: z.enum(["ADMIN", "FINANCE", "MEMBER", "VIEWER"])
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["ADMIN", "FINANCE", "MEMBER", "VIEWER"])
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  locale: z.string().trim().min(2).max(16).default("en-US"),
  timezone: z.string().trim().min(2).max(64).default("UTC")
});
