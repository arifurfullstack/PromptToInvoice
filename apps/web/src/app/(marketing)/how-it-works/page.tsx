import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "How It Works",
  description: "From natural-language prompt or manual entry to deterministic server calculation and immutable invoice issuance."
};

export default function HowItWorksPage() {
  const steps = [
    {
      num: "Step 1",
      title: "Configure your business profile once",
      body: "Enter your legal business name, address, default currency (USD or EUR), confirmed tax mode, payment terms, and invoice numbering prefix during guided onboarding."
    },
    {
      num: "Step 2",
      title: "Create a draft via prompt or manual editor",
      body: "Describe the work you completed or add line items manually from your reusable client and service catalog. Ambiguous tax or currency details are flagged for your explicit confirmation."
    },
    {
      num: "Step 3",
      title: "Verify exact deterministic totals",
      body: "Our server-side Decimal.js engine computes line net, allocated discounts, tax groups, and grand total using documented rounding policy v1.0.0."
    },
    {
      num: "Step 4",
      title: "Issue immutably, share, and track receivables",
      body: "Issuance locks the invoice number and legal snapshot so future profile or client edits never alter historical documents. Track partial and full payments in one ledger."
    }
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        How PromptToInvoice works
      </h1>
      <p className="mt-3 text-base text-slate-600">
        Fast draft creation paired with strict financial controls.
      </p>

      <div className="mt-10 space-y-5">
        {steps.map((s) => (
          <Card key={s.num}>
            <CardHeader>
              <span className="font-mono text-xs font-semibold text-indigo-700">{s.num}</span>
              <CardTitle className="text-lg">{s.title}</CardTitle>
              <CardDescription className="leading-relaxed">{s.body}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card className="mt-10 border-indigo-200 bg-indigo-50/40">
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ready to set up your workspace?</h2>
            <p className="text-xs text-slate-600">Starter is free with 5 issued invoices per month.</p>
          </div>
          <Link
            href="/register"
            className="rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
          >
            Start free
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
