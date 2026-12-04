import Decimal from "decimal.js";
import {
  CALCULATION_POLICY_VERSION,
  CURRENCY_MINOR_UNITS,
  MAX_INVOICE_LINE_ITEMS,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency
} from "@prompttoinvoice/config";
import { DomainError } from "../errors.js";

Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP
});

export type CalcTaxMode = "EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE";
export type CalcDiscountType = "PERCENTAGE" | "FIXED";

export interface InvoiceLineInput {
  sortOrder: number;
  description: string;
  quantity: string;
  unitPrice: string;
  discountType?: CalcDiscountType | null;
  discountValue?: string | null;
  taxCode?: string | null;
  taxLabel?: string | null;
  taxRate: string; // percentage e.g. "8" or "20"
}

export interface InvoiceCalculationInput {
  currency: SupportedCurrency;
  taxMode: CalcTaxMode;
  documentDiscountType?: CalcDiscountType | null;
  documentDiscountValue?: string | null;
  lines: InvoiceLineInput[];
  paymentsAllocated?: string[];
  creditsAllocated?: string[];
}

export interface CalculatedLineResult {
  sortOrder: number;
  description: string;
  quantity: string;
  unitPrice: string;
  grossBeforeDiscount: string;
  lineDiscountAmount: string;
  allocatedDocDiscount: string;
  taxCode: string | null;
  taxLabel: string;
  taxRate: string;
  netAmount: string;
  taxAmount: string;
  grossAmount: string;
}

export interface TaxBreakdownResult {
  taxCode: string | null;
  taxLabel: string;
  rateDecimal: string;
  taxableBase: string;
  taxAmount: string;
}

export interface InvoiceCalculationResult {
  policyVersion: string;
  currency: SupportedCurrency;
  taxMode: CalcTaxMode;
  lines: CalculatedLineResult[];
  taxBreakdowns: TaxBreakdownResult[];
  subtotalAmount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  amountPaid: string;
  amountCredited: string;
  amountDue: string;
}

function parseNonNegativeDecimal(value: string, field: string): Decimal {
  if (!value || value.trim() === "") {
    throw new DomainError("VALIDATION_ERROR", `${field} is required`, 422, { [field]: ["Required"] });
  }
  let parsed: Decimal;
  try {
    parsed = new Decimal(value.trim());
  } catch {
    throw new DomainError("VALIDATION_ERROR", `${field} must be a valid decimal string`, 422, {
      [field]: ["Invalid decimal"]
    });
  }
  if (!parsed.isFinite() || parsed.isNaN() || parsed.isNegative()) {
    throw new DomainError("VALIDATION_ERROR", `${field} must be a non-negative finite decimal`, 422, {
      [field]: ["Must be >= 0"]
    });
  }
  return parsed;
}

function roundCurrency(value: Decimal, minorUnits: number): Decimal {
  return value.toDecimalPlaces(minorUnits, Decimal.ROUND_HALF_UP);
}

/**
 * Deterministic largest-remainder cent distribution with lowest sortOrder tie-breaker.
 */
function allocateDocumentDiscount(
  bases: { sortOrder: number; amount: Decimal }[],
  totalDiscount: Decimal,
  minorUnits: number
): Map<number, Decimal> {
  const result = new Map<number, Decimal>();
  for (const b of bases) result.set(b.sortOrder, new Decimal(0));

  if (totalDiscount.isZero()) return result;

  const totalBase = bases.reduce((acc, b) => acc.plus(b.amount), new Decimal(0));
  if (totalBase.isZero()) return result;

  if (totalDiscount.greaterThan(totalBase)) {
    throw new DomainError(
      "VALIDATION_ERROR",
      "Document discount cannot exceed eligible line subtotal",
      422
    );
  }

  const factor = new Decimal(10).pow(minorUnits);
  const totalMinor = totalDiscount.mul(factor).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();

  const shares = bases.map((b) => {
    const exactMinor = b.amount.div(totalBase).mul(totalMinor);
    const floored = exactMinor.floor().toNumber();
    const remainder = exactMinor.minus(floored);
    return { sortOrder: b.sortOrder, floored, remainder };
  });

  let distributed = shares.reduce((acc, s) => acc + s.floored, 0);
  let leftover = totalMinor - distributed;

  const sortedByRemainder = [...shares].sort((a, b) => {
    const cmp = b.remainder.comparedTo(a.remainder);
    if (cmp !== 0) return cmp;
    return a.sortOrder - b.sortOrder;
  });

  for (let i = 0; i < leftover; i++) {
    const target = sortedByRemainder[i];
    if (target) {
      target.floored += 1;
      distributed += 1;
    }
  }

  for (const s of shares) {
    result.set(s.sortOrder, new Decimal(s.floored).div(factor));
  }

  return result;
}

export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceCalculationResult {
  if (!SUPPORTED_CURRENCIES.includes(input.currency)) {
    throw new DomainError("VALIDATION_ERROR", `Unsupported currency: ${input.currency}`, 422);
  }
  if (input.lines.length === 0) {
    throw new DomainError("VALIDATION_ERROR", "At least one line item is required", 422);
  }
  if (input.lines.length > MAX_INVOICE_LINE_ITEMS) {
    throw new DomainError(
      "VALIDATION_ERROR",
      `Maximum ${MAX_INVOICE_LINE_ITEMS} line items allowed`,
      422
    );
  }

  const minorUnits = CURRENCY_MINOR_UNITS[input.currency];
  const orderedLines = [...input.lines].sort((a, b) => a.sortOrder - b.sortOrder);

  // Pass 1: Line gross before discount & line-level discount
  const preLines = orderedLines.map((line, idx) => {
    const qty = parseNonNegativeDecimal(line.quantity, `lines.${idx}.quantity`);
    const price = parseNonNegativeDecimal(line.unitPrice, `lines.${idx}.unitPrice`);
    const taxRate =
      input.taxMode === "EXEMPT" || input.taxMode === "REVERSE_CHARGE"
        ? new Decimal(0)
        : parseNonNegativeDecimal(line.taxRate, `lines.${idx}.taxRate`);

    if (taxRate.greaterThan(100)) {
      throw new DomainError("VALIDATION_ERROR", "Tax rate cannot exceed 100%", 422);
    }

    const grossBeforeDiscount = roundCurrency(qty.mul(price), minorUnits);
    let lineDiscount = new Decimal(0);

    if (line.discountType && line.discountValue) {
      const discVal = parseNonNegativeDecimal(line.discountValue, `lines.${idx}.discountValue`);
      if (line.discountType === "PERCENTAGE") {
        if (discVal.greaterThan(100)) {
          throw new DomainError("VALIDATION_ERROR", "Line discount percentage cannot exceed 100%", 422);
        }
        lineDiscount = roundCurrency(grossBeforeDiscount.mul(discVal).div(100), minorUnits);
      } else {
        lineDiscount = roundCurrency(discVal, minorUnits);
      }
      if (lineDiscount.greaterThan(grossBeforeDiscount)) {
        throw new DomainError("VALIDATION_ERROR", "Line discount cannot exceed line amount", 422);
      }
    }

    const afterLineDiscount = grossBeforeDiscount.minus(lineDiscount);
    return {
      line,
      qty,
      price,
      taxRate,
      grossBeforeDiscount,
      lineDiscount,
      afterLineDiscount
    };
  });

  // Pass 2: Document-level discount allocation
  const totalAfterLineDiscounts = preLines.reduce(
    (acc, p) => acc.plus(p.afterLineDiscount),
    new Decimal(0)
  );
  let totalDocDiscount = new Decimal(0);
  if (input.documentDiscountType && input.documentDiscountValue) {
    const docVal = parseNonNegativeDecimal(input.documentDiscountValue, "documentDiscountValue");
    if (input.documentDiscountType === "PERCENTAGE") {
      if (docVal.greaterThan(100)) {
        throw new DomainError("VALIDATION_ERROR", "Document discount percentage cannot exceed 100%", 422);
      }
      totalDocDiscount = roundCurrency(totalAfterLineDiscounts.mul(docVal).div(100), minorUnits);
    } else {
      totalDocDiscount = roundCurrency(docVal, minorUnits);
    }
  }

  const docDiscountMap = allocateDocumentDiscount(
    preLines.map((p) => ({ sortOrder: p.line.sortOrder, amount: p.afterLineDiscount })),
    totalDocDiscount,
    minorUnits
  );

  // Pass 3: Final line net / tax / gross & tax breakdown aggregation
  const calculatedLines: CalculatedLineResult[] = [];
  const breakdownMap = new Map<
    string,
    { taxCode: string | null; taxLabel: string; rate: Decimal; taxableBase: Decimal; taxAmount: Decimal }
  >();

  let subtotal = new Decimal(0);
  let totalDiscount = new Decimal(0);
  let totalTax = new Decimal(0);
  let grandTotal = new Decimal(0);

  for (const p of preLines) {
    const allocDocDisc = docDiscountMap.get(p.line.sortOrder) ?? new Decimal(0);
    const discountedBase = p.afterLineDiscount.minus(allocDocDisc);

    let lineNet: Decimal;
    let lineTax: Decimal;
    let lineGross: Decimal;

    if (input.taxMode === "INCLUSIVE" && !p.taxRate.isZero()) {
      lineTax = roundCurrency(
        discountedBase.mul(p.taxRate).div(p.taxRate.plus(100)),
        minorUnits
      );
      lineNet = discountedBase.minus(lineTax);
      lineGross = discountedBase;
    } else {
      lineNet = discountedBase;
      lineTax = roundCurrency(lineNet.mul(p.taxRate).div(100), minorUnits);
      lineGross = lineNet.plus(lineTax);
    }

    subtotal = subtotal.plus(lineNet);
    totalDiscount = totalDiscount.plus(p.lineDiscount).plus(allocDocDisc);
    totalTax = totalTax.plus(lineTax);
    grandTotal = grandTotal.plus(lineGross);

    const taxLabel = p.line.taxLabel ?? (p.taxRate.isZero() ? "No Tax" : `Tax ${p.taxRate.toFixed(2)}%`);
    const taxKey = `${p.line.taxCode ?? ""}|${taxLabel}|${p.taxRate.toFixed(4)}`;
    const existing = breakdownMap.get(taxKey);
    if (existing) {
      existing.taxableBase = existing.taxableBase.plus(lineNet);
      existing.taxAmount = existing.taxAmount.plus(lineTax);
    } else {
      breakdownMap.set(taxKey, {
        taxCode: p.line.taxCode ?? null,
        taxLabel,
        rate: p.taxRate,
        taxableBase: lineNet,
        taxAmount: lineTax
      });
    }

    calculatedLines.push({
      sortOrder: p.line.sortOrder,
      description: p.line.description,
      quantity: p.qty.toFixed(6),
      unitPrice: p.price.toFixed(6),
      grossBeforeDiscount: p.grossBeforeDiscount.toFixed(minorUnits),
      lineDiscountAmount: p.lineDiscount.toFixed(minorUnits),
      allocatedDocDiscount: allocDocDisc.toFixed(minorUnits),
      taxCode: p.line.taxCode ?? null,
      taxLabel,
      taxRate: p.taxRate.toFixed(4),
      netAmount: lineNet.toFixed(minorUnits),
      taxAmount: lineTax.toFixed(minorUnits),
      grossAmount: lineGross.toFixed(minorUnits)
    });
  }

  const amountPaid = (input.paymentsAllocated ?? []).reduce(
    (acc, val, idx) => acc.plus(roundCurrency(parseNonNegativeDecimal(val, `payments.${idx}`), minorUnits)),
    new Decimal(0)
  );
  const amountCredited = (input.creditsAllocated ?? []).reduce(
    (acc, val, idx) => acc.plus(roundCurrency(parseNonNegativeDecimal(val, `credits.${idx}`), minorUnits)),
    new Decimal(0)
  );

  const rawDue = grandTotal.minus(amountCredited).minus(amountPaid);
  const amountDue = rawDue.isNegative() ? new Decimal(0) : rawDue;

  const taxBreakdowns: TaxBreakdownResult[] = Array.from(breakdownMap.values()).map((b) => ({
    taxCode: b.taxCode,
    taxLabel: b.taxLabel,
    rateDecimal: b.rate.toFixed(4),
    taxableBase: b.taxableBase.toFixed(minorUnits),
    taxAmount: b.taxAmount.toFixed(minorUnits)
  }));

  return {
    policyVersion: CALCULATION_POLICY_VERSION,
    currency: input.currency,
    taxMode: input.taxMode,
    lines: calculatedLines,
    taxBreakdowns,
    subtotalAmount: subtotal.toFixed(minorUnits),
    discountAmount: totalDiscount.toFixed(minorUnits),
    taxAmount: totalTax.toFixed(minorUnits),
    totalAmount: grandTotal.toFixed(minorUnits),
    amountPaid: amountPaid.toFixed(minorUnits),
    amountCredited: amountCredited.toFixed(minorUnits),
    amountDue: amountDue.toFixed(minorUnits)
  };
}
