import { z } from "zod";

const decimalStr = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,6})?$/, "Must be a valid non-negative decimal string");

const dateOnlyStr = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format");

export const invoiceLineItemSchema = z.object({
  sortOrder: z.number().int().min(1).max(100),
  description: z.string().trim().min(1, "Line description is required").max(500),
  quantity: decimalStr,
  unit: z.string().trim().min(1).max(32).default("hour"),
  unitPrice: decimalStr,
  discountType: z.enum(["PERCENTAGE", "FIXED"]).optional().nullable(),
  discountValue: decimalStr.optional().nullable(),
  taxCode: z.string().trim().max(32).optional().nullable(),
  taxLabel: z.string().trim().max(100).optional().nullable(),
  taxRate: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,4})?$/)
    .default("0")
});

export const invoiceDraftCreateSchema = z.object({
  profileId: z.string().uuid("Select a valid business profile"),
  clientId: z.string().uuid().optional().nullable(),
  series: z.string().trim().min(1).max(12).default("INV"),
  draftReference: z.string().trim().max(80).optional().nullable(),
  purchaseOrderRef: z.string().trim().max(80).optional().nullable(),
  currency: z.enum(["USD", "EUR"]).default("USD"),
  locale: z.string().trim().min(2).max(16).default("en-US"),
  taxMode: z.enum(["EXCLUSIVE", "INCLUSIVE", "EXEMPT", "REVERSE_CHARGE"]).default("EXCLUSIVE"),
  issueDate: dateOnlyStr.optional().nullable(),
  supplyDate: dateOnlyStr.optional().nullable(),
  dueDate: dateOnlyStr.optional().nullable(),
  documentDiscountType: z.enum(["PERCENTAGE", "FIXED"]).optional().nullable(),
  documentDiscountValue: decimalStr.optional().nullable(),
  publicNotes: z.string().trim().max(3000).optional().nullable(),
  internalNotes: z.string().trim().max(3000).optional().nullable(),
  paymentInstructions: z.string().trim().max(2000).optional().nullable(),
  lines: z.array(invoiceLineItemSchema).min(1, "At least one line item is required").max(100)
});

export const invoiceDraftUpdateSchema = invoiceDraftCreateSchema.partial().extend({
  version: z.number().int().min(1)
});

export const invoiceVoidSchema = z.object({
  reason: z.string().trim().min(5, "A void reason (at least 5 characters) is required").max(500)
});

export const recordPaymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter a valid positive amount (up to 2 decimals)"),
  currency: z.enum(["USD", "EUR"]),
  occurredAt: dateOnlyStr,
  method: z.enum(["BANK_TRANSFER", "CASH", "CARD", "OTHER"]).default("BANK_TRANSFER"),
  reference: z.string().trim().max(120).optional().nullable(),
  internalNote: z.string().trim().max(500).optional().nullable()
});

export const reversePaymentSchema = z.object({
  reason: z.string().trim().min(5, "Reversal reason is required").max(500)
});
