import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@prompttoinvoice/ui";

const USE_CASES: Record<
  string,
  { title: string; subtitle: string; points: string[] }
> = {
  freelancers: {
    title: "Invoicing for Freelancers",
    subtitle: "Send clean, accurate invoices in minutes without wrestling with spreadsheets.",
    points: [
      "Start on the free Starter plan with 5 issued invoices per month and 1 business profile.",
      "Switch between USD and EUR per invoice with exact two-decimal rounding.",
      "Reuse client details and service rates so repeat billing takes seconds."
    ]
  },
  consultants: {
    title: "Invoicing for Consultants",
    subtitle: "Handle hourly engagements, retainers, discounts, and partial payments with precision.",
    points: [
      "Deterministic Decimal.js calculations for fractional hours and percentage or fixed discounts.",
      "Clear payment terms (Net 7/15/30/60) and partial payment ledger tracking.",
      "Immutable issued snapshots protect historical billing records."
    ]
  },
  agencies: {
    title: "Invoicing for Agencies",
    subtitle: "Organize client billing across projects with multi-tenant workspace isolation.",
    points: [
      "Role-based permissions separating Owners, Admins, Finance, Members, and Viewers.",
      "Multi-profile support and team seat controls built into the workspace entitlement engine.",
      "Append-only audit logs for team and financial changes."
    ]
  },
  "small-businesses": {
    title: "Invoicing for Small Service Businesses",
    subtitle: "Professional receivables tracking without the complexity of a full accounting suite.",
    points: [
      "Configurable exclusive, inclusive, exempt, and reverse-charge tax modes.",
      "Sequential invoice numbering per business profile and series.",
      "Currency-separated receivables summaries and exportable registers."
    ]
  }
};

export default async function UseCasePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const uc = USE_CASES[slug];
  if (!uc) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <Badge variant="accent">Use Case</Badge>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        {uc.title}
      </h1>
      <p className="mt-3 text-base text-slate-600">{uc.subtitle}</p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-base">Key Workflow Benefits</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2.5 pl-5 text-sm text-slate-700">
            {uc.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          <div className="mt-6 flex gap-3">
            <Link
              href="/register"
              className="rounded-full bg-indigo-700 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-800"
            >
              Start free
            </Link>
            <Link
              href="/pricing"
              className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              View pricing
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
