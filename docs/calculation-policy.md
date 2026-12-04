# PromptToInvoice — Deterministic Financial Calculation Policy

Policy Version: `1.0.0`

## 1. Fundamental Invariants
1. **No floating-point money**: All monetary inputs are accepted as decimal strings, computed with `Decimal.js` (precision 28, `ROUND_HALF_UP`), and persisted in PostgreSQL `NUMERIC` columns.
2. **AI never computes authoritative totals**: AI outputs structured draft proposals (descriptions, quantities, unit prices, tax hints). The server recalculates every subtotal, discount, tax line, and grand total deterministically.
3. **Immutable issued snapshots**: Once an invoice transitions from `DRAFT` to `ISSUED`, its line totals, tax breakdowns, currency, and `calculation_policy_version` are frozen. Editing client, profile, or catalog records never alters historical issued documents.
4. **Currency isolation**: An invoice has a single ISO-4217 currency (`USD` or `EUR` at launch, 2 minor units). Payments and credit notes default to matching document currency; cross-currency sums are prohibited in analytics and ledgers.

## 2. Precision & Rounding Rules
- **Quantity & Unit Price**: Stored up to 6 decimal places (`NUMERIC(18, 6)`), non-negative.
- **Tax Rate**: Stored as percentage up to 4 decimal places (`NUMERIC(7, 4)`), e.g., `8.0000` for 8%, `20.0000` for 20%. Range validated `0 <= rate <= 100`.
- **Monetary Totals**: Rounded to currency minor units (`2` decimals for USD/EUR, `NUMERIC(18, 2)`) using `ROUND_HALF_UP`.

## 3. Line-Level Calculation Formulas

### A. Tax-Exclusive Mode (`EXCLUSIVE`)
1. `grossBeforeDiscount = round2(quantity * unitPrice)`
2. Line discount:
   - Percentage: `lineDiscount = round2(grossBeforeDiscount * (discountRate / 100))`
   - Fixed: `lineDiscount = round2(discountAmount)`
   - Guard: `0 <= lineDiscount <= grossBeforeDiscount`
3. `netAfterLineDiscount = grossBeforeDiscount - lineDiscount`
4. Document-level discount (if any) is allocated across lines proportionally by `netAfterLineDiscount`, with residual cents distributed via **deterministic largest-remainder method** (tie-breaker: lowest `sortOrder`).
5. `lineNet = netAfterLineDiscount - allocatedDocumentDiscount`
6. `lineTax = round2(lineNet * (taxRate / 100))`
7. `lineGross = lineNet + lineTax`

### B. Tax-Inclusive Mode (`INCLUSIVE`)
1. `grossBeforeDiscount = round2(quantity * unitPrice)`
2. `discountedGross = grossBeforeDiscount - lineDiscount - allocatedDocumentDiscount`
3. `lineTax = round2(discountedGross * taxRate / (100 + taxRate))`
4. `lineNet = discountedGross - lineTax`
5. `lineGross = discountedGross`

## 4. Document Reconciliation Invariants
- `subtotalAmount = sum(line.net)`
- `discountAmount = sum(line.lineDiscount + line.allocatedDocumentDiscount)`
- `taxAmount = sum(line.tax)`
- `totalAmount = sum(line.gross) == subtotalAmount + taxAmount`
- `amountDue = max(0, totalAmount - sum(issuedCredits) - sum(finalizedNetPayments))`

## 5. Golden Reference Test Cases
- **FIN-01 (Exclusive)**: `10 hours × $120.00 = $1,200.00`; 10% discount = `$120.00`; net = `$1,080.00`; 8% tax = `$86.40`; total = `$1,166.40`; partial payment `$400.00` → balance `$766.40`.
- **FIN-02 (Inclusive)**: `1 × €120.00` inclusive at 20% VAT → net = `€100.00`, tax = `€20.00`, total = `€120.00`.
