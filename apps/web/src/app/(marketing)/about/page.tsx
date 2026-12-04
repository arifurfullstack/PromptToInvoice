import type { Metadata } from "next";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "About",
  description: "About PromptToInvoice — deterministic invoicing and receivables software."
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-6">
      <Badge variant="accent">About PromptToInvoice</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        Practical invoicing software built on deterministic financial math
      </h1>
      <p className="text-base leading-relaxed text-slate-600">
        PromptToInvoice was designed for freelancers, consultants, agencies, and small service
        businesses in the US and Europe who want the speed of natural-language draft entry without
        compromising financial accuracy or tenant security.
      </p>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Our Core Product Boundaries</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p>• PromptToInvoice is an invoicing and receivables tool—not a full accounting suite, tax filing service, or bank.</p>
          <p>• AI generates editable draft proposals only; all totals, taxes, numbering, and balances are computed deterministically server-side.</p>
          <p>• Manual invoicing remains fully available regardless of AI availability.</p>
        </CardContent>
      </Card>
    </div>
  );
}
