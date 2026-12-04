import Link from "next/link";
import { prisma } from "@prompttoinvoice/db";
import { calculateInvoiceTotals } from "@prompttoinvoice/domain";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Check, FileText, ShieldCheck, Calculator } from "lucide-react";

export const dynamic = "force-dynamic";

function formatPrice(cents: number | null | undefined, interval: string | undefined): string {
  if (interval === "CUSTOM" || cents === null || cents === undefined) {
    return "Custom";
  }
  if (cents === 0) return "$0";
  return `$${(cents / 100).toFixed(0)}/mo`;
}

function formatEntitlement(featureKey: string, limitValue: number | null, isUnlimited: boolean, isEnabled: boolean): string | null {
  if (!isEnabled) return null;
  switch (featureKey) {
    case "invoices.issued_per_month":
      return isUnlimited ? "Unlimited issued invoices / month*" : `${limitValue ?? 0} issued invoices / month`;
    case "ai.generations_per_month":
      return isUnlimited ? "Custom AI draft generations" : `${limitValue ?? 0} AI draft generations / month`;
    case "business_profiles.max":
      return isUnlimited ? "Custom business profiles" : `${limitValue ?? 1} business profile${limitValue === 1 ? "" : "s"}`;
    case "team.seats_max":
      return isUnlimited ? "Custom team seats" : `${limitValue ?? 1} active seat${limitValue === 1 ? "" : "s"}`;
    case "templates.branded":
      return "Branded invoice templates";
    case "reports.advanced":
      return "Advanced aging & tax reports";
    default:
      return null;
  }
}

export default async function HomePage() {
  const plans = await prisma.plan.findMany({
    where: { status: "PUBLISHED", isPublic: true },
    orderBy: { sortOrder: "asc" },
    include: {
      versions: {
        where: { status: "PUBLISHED" },
        orderBy: { version: "desc" },
        take: 1,
        include: {
          prices: { where: { isActive: true, currency: "USD" } },
          entitlements: { orderBy: { featureKey: "asc" } }
        }
      }
    }
  });

  // Live deterministic calculation preview using shared Decimal.js domain engine (clearly labeled sample)
  const sampleCalculation = calculateInvoiceTotals({
    currency: "USD",
    taxMode: "EXCLUSIVE",
    lines: [
      {
        sortOrder: 1,
        description: "Product architecture consulting",
        quantity: "10",
        unitPrice: "120.00",
        discountType: "PERCENTAGE",
        discountValue: "10",
        taxCode: "EXAMPLE-8",
        taxLabel: "Example Tax (8%)",
        taxRate: "8"
      }
    ],
    paymentsAllocated: ["400.00"]
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-700 text-white">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            PromptToInvoice
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-5 text-sm text-slate-600">
            <a href="#architecture" className="hidden whitespace-nowrap hover:text-slate-900 md:inline">
              How it works
            </a>
            <a href="#pricing" className="hidden whitespace-nowrap hover:text-slate-900 sm:inline">
              Pricing
            </a>
            <Link
              href="/login"
              className="whitespace-nowrap text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="whitespace-nowrap rounded-md bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-800"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <section className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <Badge variant="accent">Phase 1 Foundation — Live PostgreSQL Connected</Badge>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Describe your work. Issue deterministic, audit-ready invoices.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              PromptToInvoice turns natural descriptions into structured, editable invoice drafts while
              calculating every subtotal, discount, tax line, and balance with exact decimal arithmetic.
              A full manual workflow is always available.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2" id="architecture">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Calculator className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  Deterministic Ledger Math
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Powered by Decimal.js and PostgreSQL NUMERIC columns. AI creates validated drafts only;
                  the server computes authoritative totals.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  Multi-Tenant Isolation
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Workspace-scoped records, immutable issued snapshots, and deny-by-default server-side
                  RBAC.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card>
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Sample Deterministic Calculation</CardTitle>
                  <Badge variant="neutral">Sample Data Only</Badge>
                </div>
                <CardDescription>
                  Computed live on the server with Calculation Policy v{sampleCalculation.policyVersion}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>10 hrs × $120.00 (10% discount)</span>
                    <span className="font-mono text-slate-900">${sampleCalculation.subtotalAmount}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Example Tax (8.00% exclusive)</span>
                    <span className="font-mono text-slate-900">${sampleCalculation.taxAmount}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
                    <span>Invoice Total ({sampleCalculation.currency})</span>
                    <span className="font-mono">${sampleCalculation.totalAmount}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Partial Payment Recorded</span>
                    <span className="font-mono text-emerald-700">-${sampleCalculation.amountPaid}</span>
                  </div>
                  <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 font-semibold text-indigo-900">
                    <span>Outstanding Balance</span>
                    <span className="font-mono">${sampleCalculation.amountDue}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="pricing" className="mt-16 border-t border-slate-200 pt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Published Plan Catalog
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Loaded directly from PostgreSQL (`plans`, `plan_versions`, `plan_prices`, `plan_entitlements`).
              </p>
            </div>
            <Badge variant="success">{plans.length} Published Tiers</Badge>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const latest = plan.versions[0];
              const price = latest?.prices[0];
              const features = (latest?.entitlements ?? [])
                .map((e) => formatEntitlement(e.featureKey, e.limitValue, e.isUnlimited, e.isEnabled))
                .filter((label): label is string => Boolean(label));

              return (
                <Card key={plan.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{plan.name}</CardTitle>
                      {plan.slug === "professional" ? (
                        <Badge variant="accent">Popular</Badge>
                      ) : null}
                    </div>
                    <div className="mt-2 text-2xl font-semibold text-slate-900">
                      {formatPrice(price?.unitAmountCents, price?.interval)}
                    </div>
                    <CardDescription className="mt-1">{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-xs text-slate-700">
                      {features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-700" aria-hidden="true" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            *Unlimited monthly invoice issuance is subject to published anti-abuse controls. Business tier
            multi-user and multi-profile capabilities are gated on Phase 12 commercial delivery.
          </p>
        </section>
      </main>
    </div>
  );
}
