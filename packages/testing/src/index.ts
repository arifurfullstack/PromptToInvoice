import type { InvoiceCalculationInput } from "@prompttoinvoice/domain";

export const GOLDEN_FIN_01_INPUT: InvoiceCalculationInput = {
  currency: "USD",
  taxMode: "EXCLUSIVE",
  lines: [
    {
      sortOrder: 1,
      description: "Consulting services",
      quantity: "10",
      unitPrice: "120.00",
      discountType: "PERCENTAGE",
      discountValue: "10",
      taxCode: "US-SALES-8",
      taxLabel: "Sales Tax 8%",
      taxRate: "8"
    }
  ],
  paymentsAllocated: ["400.00"]
};

export const GOLDEN_FIN_02_INPUT: InvoiceCalculationInput = {
  currency: "EUR",
  taxMode: "INCLUSIVE",
  lines: [
    {
      sortOrder: 1,
      description: "Advisory retainer",
      quantity: "1",
      unitPrice: "120.00",
      taxCode: "EU-VAT-20",
      taxLabel: "VAT 20%",
      taxRate: "20"
    }
  ]
};
