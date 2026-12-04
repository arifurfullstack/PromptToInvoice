import type { Metadata } from "next";
import { Badge } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "Terms of Service (Draft)",
  description: "Draft terms of service for PromptToInvoice pending legal counsel signoff."
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-5">
      <Badge variant="warning">Draft Terms v1.0.0 — Pending Legal Counsel Signoff</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Terms of Service</h1>
      <p className="text-sm leading-relaxed text-slate-700">
        PromptToInvoice provides cloud invoicing and receivables software. It does not provide tax,
        legal, or accounting advice, nor does it act as a bank or custodian of customer funds. Users
        remain responsible for confirming applicable tax rates, legal invoice fields, and statutory
        e-invoicing obligations in their jurisdiction.
      </p>
    </div>
  );
}
