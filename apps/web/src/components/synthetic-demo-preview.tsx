"use client";

import { useMemo, useState } from "react";
import { calculateInvoiceTotals } from "@prompttoinvoice/domain/calculator";
import { Badge } from "@prompttoinvoice/ui";

const PRESETS = [
  {
    label: "US Consulting (Exclusive 8%)",
    prompt: "Invoice Acme Corp for 10 hours of architecture consulting at $120/hr, 10% discount, 8% tax, net 30.",
    currency: "USD" as const,
    taxMode: "EXCLUSIVE" as const,
    quantity: "10",
    unitPrice: "120.00",
    discountPct: "10",
    taxRate: "8",
    description: "Architecture consulting (10 hrs)"
  },
  {
    label: "EU Advisory (Inclusive 20% VAT)",
    prompt: "Bill Berlin Studio €120 inclusive of 20% VAT for advisory review.",
    currency: "EUR" as const,
    taxMode: "INCLUSIVE" as const,
    quantity: "1",
    unitPrice: "120.00",
    discountPct: "0",
    taxRate: "20",
    description: "Advisory review (VAT inclusive)"
  }
];

export function SyntheticDemoPreview() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = PRESETS[presetIdx] ?? PRESETS[0]!;

  const calc = useMemo(() => {
    return calculateInvoiceTotals({
      currency: preset.currency,
      taxMode: preset.taxMode,
      lines: [
        {
          sortOrder: 1,
          description: preset.description,
          quantity: preset.quantity,
          unitPrice: preset.unitPrice,
          discountType: preset.discountPct !== "0" ? "PERCENTAGE" : null,
          discountValue: preset.discountPct !== "0" ? preset.discountPct : null,
          taxLabel: `Confirmed Tax (${preset.taxRate}%)`,
          taxRate: preset.taxRate
        }
      ]
    });
  }, [preset]);

  const symbol = calc.currency === "EUR" ? "€" : "$";

  return (
    <div className="mx-auto mt-10 max-w-4xl rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg shadow-indigo-950/5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <Badge variant="accent">Interactive Synthetic Preview</Badge>
          <span className="text-xs text-slate-500">
            Policy v{calc.policyVersion} · Exact Decimal.js Math
          </span>
        </div>
        <div className="flex gap-2">
          {PRESETS.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setPresetIdx(idx)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                idx === presetIdx
                  ? "bg-indigo-700 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            1. Natural-Language Prompt (Sample)
          </p>
          <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-sm leading-relaxed text-slate-800">
            “{preset.prompt}”
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Sample data only — this preview runs locally with our deterministic calculation engine
            and does not create a real invoice or invoke external AI providers.
          </p>
        </div>

        <div className="md:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            2. Deterministic Server-Equivalent Breakdown
          </p>
          <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            <div className="flex justify-between text-slate-700">
              <span>{preset.description}</span>
              <span className="font-mono font-medium text-slate-900">
                {symbol}{calc.lines[0]?.grossBeforeDiscount}
              </span>
            </div>
            {calc.discountAmount !== "0.00" ? (
              <div className="mt-1.5 flex justify-between text-xs text-slate-600">
                <span>Discount ({preset.discountPct}%)</span>
                <span className="font-mono text-emerald-700">-{symbol}{calc.discountAmount}</span>
              </div>
            ) : null}
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-xs text-slate-600">
              <span>Net Subtotal</span>
              <span className="font-mono text-slate-900">{symbol}{calc.subtotalAmount}</span>
            </div>
            <div className="mt-1 flex justify-between text-xs text-slate-600">
              <span>Confirmed Tax ({preset.taxRate}% {preset.taxMode.toLowerCase()})</span>
              <span className="font-mono text-slate-900">{symbol}{calc.taxAmount}</span>
            </div>
            <div className="mt-2.5 flex justify-between border-t border-slate-200 pt-2.5 text-base font-semibold text-slate-900">
              <span>Total ({calc.currency})</span>
              <span className="font-mono text-indigo-800">{symbol}{calc.totalAmount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
