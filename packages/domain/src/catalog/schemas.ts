import { z } from "zod";

const nonNegativeDecimalString = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,6})?$/, "Must be a valid non-negative decimal (up to 6 decimal places)");

const taxRateString = z
  .string()
  .trim()
  .regex(/^\d{1,3}(\.\d{1,4})?$/, "Must be a valid percentage (0 to 100)")
  .refine((val) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 && n <= 100;
  }, "Tax rate must be between 0 and 100");

export const businessProfileCreateSchema = z.object({
  legalName: z.string().trim().min(2, "Legal name is required").max(160),
  displayName: z.string().trim().min(2, "Display name is required").max(120),
  registrationNumber: z.string().trim().max(80).optional(),
  taxId: z.string().trim().max(64).optional(),
  countryCode: z.string().trim().length(2, "2-letter ISO country code required").toUpperCase(),
  region: z.string().trim().max(80).optional(),
  streetAddress: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(32).optional(),
  contactEmail: z.string().trim().email("Valid contact email required").max(255),
  contactPhone: z.string().trim().max(40).optional(),
  website: z.string().trim().max(255).optional(),
  brandColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use hex color e.g. #3730A3").optional(),
  defaultCurrency: z.enum(["USD", "EUR"]).default("USD"),
  timezone: z.string().trim().min(2).max(64).default("UTC"),
  locale: z.string().trim().min(2).max(16).default("en-US"),
  defaultPaymentTerms: z.coerce.number().int().min(0).max(365).default(30),
  defaultTaxMode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  defaultNotes: z.string().trim().max(2000).optional(),
  defaultFooter: z.string().trim().max(1000).optional(),
  paymentInstructions: z.string().trim().max(2000).optional(),
  invoiceSeries: z.string().trim().min(1).max(12).regex(/^[A-Z0-9-]+$/i).default("INV")
});

export const businessProfileUpdateSchema = businessProfileCreateSchema.partial();

export const clientCreateSchema = z.object({
  clientType: z.enum(["INDIVIDUAL", "COMPANY"]).default("COMPANY"),
  legalName: z.string().trim().min(2, "Client legal name is required").max(160),
  displayName: z.string().trim().min(2, "Display name is required").max(120),
  email: z.string().trim().email("Valid client email is required").max(255),
  phone: z.string().trim().max(40).optional(),
  taxId: z.string().trim().max(64).optional(),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  region: z.string().trim().max(80).optional(),
  streetAddress: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(32).optional(),
  defaultCurrency: z.enum(["USD", "EUR"]).default("USD"),
  paymentTerms: z.coerce.number().int().min(0).max(365).optional(),
  internalNotes: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(20).optional()
});

export const clientUpdateSchema = clientCreateSchema.partial();

export const catalogItemCreateSchema = z.object({
  profileId: z.string().uuid().optional().nullable(),
  sku: z.string().trim().max(64).optional(),
  name: z.string().trim().min(2, "Item name is required").max(140),
  description: z.string().trim().max(1000).optional(),
  unit: z.string().trim().min(1).max(32).default("hour"),
  defaultQuantity: nonNegativeDecimalString.default("1"),
  unitPrice: nonNegativeDecimalString,
  currency: z.enum(["USD", "EUR"]).default("USD"),
  taxCodeId: z.string().uuid().optional().nullable(),
  category: z.string().trim().max(64).optional()
});

export const catalogItemUpdateSchema = catalogItemCreateSchema.partial();

export const taxCodeCreateSchema = z.object({
  profileId: z.string().uuid().optional().nullable(),
  code: z.string().trim().min(2, "Code is required").max(32).toUpperCase(),
  label: z.string().trim().min(2, "Label is required").max(100),
  jurisdiction: z.string().trim().max(64).optional(),
  mode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  rateDecimal: taxRateString,
  legalNote: z.string().trim().max(500).optional()
});

export const taxCodeUpdateSchema = taxCodeCreateSchema.partial();
