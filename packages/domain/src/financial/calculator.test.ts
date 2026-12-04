import { describe, expect, it } from "vitest";
import {
  calculateInvoiceTotals,
  DomainError,
  formatErrorEnvelope,
  hasWorkspacePermission
} from "../index.js";

describe("Deterministic Financial Calculation Engine (FR-031)", () => {
  it("FIN-01: 10 hrs x $120, 10% discount, 8% exclusive tax, $400 partial payment", () => {
    const result = calculateInvoiceTotals({
      currency: "USD",
      taxMode: "EXCLUSIVE",
      lines: [
        {
          sortOrder: 1,
          description: "Consulting",
          quantity: "10",
          unitPrice: "120.00",
          discountType: "PERCENTAGE",
          discountValue: "10",
          taxCode: "SALES-8",
          taxLabel: "Sales Tax 8%",
          taxRate: "8"
        }
      ],
      paymentsAllocated: ["400.00"]
    });

    expect(result.policyVersion).toBe("1.0.0");
    expect(result.discountAmount).toBe("120.00");
    expect(result.subtotalAmount).toBe("1080.00");
    expect(result.taxAmount).toBe("86.40");
    expect(result.totalAmount).toBe("1166.40");
    expect(result.amountPaid).toBe("400.00");
    expect(result.amountDue).toBe("766.40");
  });

  it("FIN-02: EUR 120.00 inclusive at 20% VAT produces EUR 100.00 net and EUR 20.00 tax", () => {
    const result = calculateInvoiceTotals({
      currency: "EUR",
      taxMode: "INCLUSIVE",
      lines: [
        {
          sortOrder: 1,
          description: "Advisory",
          quantity: "1",
          unitPrice: "120.00",
          taxCode: "VAT-20",
          taxLabel: "VAT 20%",
          taxRate: "20"
        }
      ]
    });

    expect(result.subtotalAmount).toBe("100.00");
    expect(result.taxAmount).toBe("20.00");
    expect(result.totalAmount).toBe("120.00");
    expect(result.amountDue).toBe("120.00");
  });

  it("allocates document-level fixed discount deterministically with largest-remainder tie-breaker", () => {
    const result = calculateInvoiceTotals({
      currency: "USD",
      taxMode: "EXCLUSIVE",
      documentDiscountType: "FIXED",
      documentDiscountValue: "1.00",
      lines: [
        { sortOrder: 1, description: "Line A", quantity: "1", unitPrice: "10.00", taxRate: "0" },
        { sortOrder: 2, description: "Line B", quantity: "1", unitPrice: "10.00", taxRate: "0" },
        { sortOrder: 3, description: "Line C", quantity: "1", unitPrice: "10.00", taxRate: "0" }
      ]
    });

    expect(result.lines[0]?.allocatedDocDiscount).toBe("0.34");
    expect(result.lines[1]?.allocatedDocDiscount).toBe("0.33");
    expect(result.lines[2]?.allocatedDocDiscount).toBe("0.33");
    expect(result.discountAmount).toBe("1.00");
    expect(result.subtotalAmount).toBe("29.00");
    expect(result.totalAmount).toBe("29.00");
  });

  it("rejects negative quantities and excessive discounts", () => {
    expect(() =>
      calculateInvoiceTotals({
        currency: "USD",
        taxMode: "EXCLUSIVE",
        lines: [{ sortOrder: 1, description: "Bad", quantity: "-1", unitPrice: "10", taxRate: "0" }]
      })
    ).toThrow(DomainError);

    expect(() =>
      calculateInvoiceTotals({
        currency: "USD",
        taxMode: "EXCLUSIVE",
        lines: [
          {
            sortOrder: 1,
            description: "Over-discounted",
            quantity: "1",
            unitPrice: "10",
            discountType: "FIXED",
            discountValue: "20",
            taxRate: "0"
          }
        ]
      })
    ).toThrow(DomainError);
  });
});

describe("RBAC permissions & error envelope", () => {
  it("enforces deny-by-default workspace permissions", () => {
    expect(hasWorkspacePermission("OWNER", "workspace.manage")).toBe(true);
    expect(hasWorkspacePermission("ADMIN", "workspace.manage")).toBe(false);
    expect(hasWorkspacePermission("MEMBER", "invoices.issue")).toBe(false);
    expect(hasWorkspacePermission("FINANCE", "payments.record")).toBe(true);
    expect(hasWorkspacePermission("VIEWER", "clients.write")).toBe(false);
  });

  it("sanitizes unknown errors without leaking stack traces", () => {
    const formatted = formatErrorEnvelope(new Error("Internal DB secret"), "req_1");
    expect(formatted.status).toBe(500);
    expect(formatted.body.error.code).toBe("INTERNAL_ERROR");
    expect(formatted.body.error.message).not.toContain("secret");
  });
});
