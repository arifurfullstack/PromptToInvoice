import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@prompttoinvoice/db";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Check } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Published PromptToInvoice subscription plans loaded directly from our database catalog."
};

function formatPrice(cents: number | null | undefined, interval: string | undefined): string {
  if (interval === "CUSTOM" || cents === null || cents === undefined) return "Custom";
  if (cents === 0) return "$0 / month";
  return `$${(cents / 100).toFixed(0)} / month`;
}

function entitlementLabel(key: string, limit: number | null, isUnlimited: boolean, isEnabled: boolean): string | null {
  if (!isEnabled) return null;
  switch (key) {
    case "invoices.issued_per_month":
      return isUnlimited ? "Unlimited issued invoices / month*" : `${limit ?? 0} issued invoices / month`;
    case "business_profiles.max":
      return isUnlimited ? "Custom business profiles" : `${limit ?? 1} business profile${limit === 1 ? "" : "s"}`;
    case "team.seats_max":
      return isUnlimited ? "Custom team seats" : `${limit ?? 1} active seat${limit === 1 ? "" : "s"}`;
    case "ai.generations_per_month":
      return isUnlimited ? "Custom AI draft quota" : `${limit ?? 0} AI draft generations / month`;
    case "templates.branded":
      return "Branded invoice templates";
    case "reports.advanced":
      return "Advanced aging & tax reporting";
    default:
      return null;
  }
}

export default async function PricingPage() {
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-3xl">
        <Badge variant="accent">Live Plan Catalog</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Simple pricing that scales with your invoicing volume
        </h1>
        <p className="mt-3 text-base text-slate-600">
          All plans support USD and EUR invoicing with deterministic server calculations. Subscription
          fees are billed in USD and are separate from invoices you issue to your clients.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const latest = plan.versions[0];
          const price = latest?.prices[0];
          const features = (latest?.entitlements ?? [])
            .map((e) => entitlementLabel(e.featureKey, e.limitValue, e.isUnlimited, e.isEnabled))
            .filter((x): x is string => Boolean(x));

          return (
            <Card key={plan.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  {plan.slug === "professional" ? <Badge variant="accent">Popular</Badge> : null}
                </div>
                <div className="mt-2 text-2xl font-semibold text-slate-900">
                  {formatPrice(price?.unitAmountCents, price?.interval)}
                </div>
                <CardDescription className="mt-1 text-xs">{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <ul className="space-y-2.5 text-xs text-slate-700">
                  {features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-700" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {plan.slug === "starter" ? (
                  <Link
                    href="/register"
                    className="block w-full rounded-md bg-indigo-700 px-3 py-2 text-center text-xs font-medium text-white hover:bg-indigo-800"
                  >
                    Get started free
                  </Link>
                ) : (
                  <Link
                    href={`/contact?plan=${plan.slug}`}
                    className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-center text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    {plan.slug === "enterprise" ? "Contact sales" : "Register interest"}
                  </Link>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-slate-500">
        *Unlimited monthly invoice issuance is subject to published anti-abuse controls. Self-serve
        paid checkout for Professional and Business tiers activates after Phase 9 Stripe Billing and
        tier entitlement verification are complete.
      </p>
    </div>
  );
}
