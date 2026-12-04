import Link from "next/link";
import { prisma } from "@prompttoinvoice/db";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { SyntheticDemoPreview } from "@/components/synthetic-demo-preview";
import {
  ArrowRight,
  Calculator,
  Check,
  FileCheck2,
  Globe,
  ShieldCheck,
  Sparkles,
  Users
} from "lucide-react";

export const dynamic = "force-dynamic";

function formatPrice(cents: number | null | undefined, interval: string | undefined): string {
  if (interval === "CUSTOM" || cents === null || cents === undefined) return "Custom";
  if (cents === 0) return "$0";
  return `$${(cents / 100).toFixed(0)}/mo`;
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

  return (
    <div>
      {/* Hero section inspired by bright, airy editorial SaaS layout */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-indigo-50/60 pb-20 pt-14 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-medium text-indigo-800">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Deterministic Invoicing & Receivables for US & Europe</span>
            </div>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Turn Plain Language Into{" "}
              <span className="text-indigo-700">Audit-Ready Invoices</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Describe your completed work naturally to receive a structured, editable invoice draft.
              Every subtotal, discount, tax line, and balance is computed deterministically on the
              server—with a full manual editor always available.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-indigo-700 px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-800"
              >
                Start free on Starter
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
              >
                See how it works
              </Link>
            </div>
          </div>

          <SyntheticDemoPreview />
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Built for accuracy, not guesswork
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            AI accelerates draft entry, while our PostgreSQL and Decimal.js ledger engine owns every
            financial number and legal snapshot.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Describe or enter work",
              body: "Write a plain-language prompt or use the structured manual invoice editor with reusable clients, profiles, and catalog rates.",
              icon: Sparkles
            },
            {
              step: "02",
              title: "Review exact deterministic totals",
              body: "Confirm tax mode (exclusive, inclusive, exempt, or reverse charge) and review server-verified line totals before issuance.",
              icon: Calculator
            },
            {
              step: "03",
              title: "Issue, deliver & track balances",
              body: "Lock an immutable invoice snapshot with unique sequential numbering, share securely, and record partial or full payments.",
              icon: FileCheck2
            }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">{item.step}</span>
                  </div>
                  <CardTitle className="mt-3 text-base">{item.title}</CardTitle>
                  <CardDescription className="mt-1 leading-relaxed">{item.body}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Use Cases */}
      <section className="border-y border-slate-200 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Designed for service businesses in the US & Europe
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { slug: "freelancers", title: "Freelancers", desc: "Fast client billing in USD or EUR without spreadsheet math." },
              { slug: "consultants", title: "Consultants", desc: "Hourly and retainer invoicing with clear payment terms and tracking." },
              { slug: "agencies", title: "Agencies", desc: "Reusable client directories, catalog rates, and team role controls." },
              { slug: "small-businesses", title: "Small Businesses", desc: "Immutable invoice numbering, audit logs, and receivables visibility." }
            ].map((uc) => (
              <Link
                key={uc.slug}
                href={`/use-cases/${uc.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300"
              >
                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                  {uc.title} →
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{uc.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live DB Pricing Preview */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Transparent, database-backed plans
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Start free with 5 issued invoices per month. Upgrade only when your volume grows.
            </p>
          </div>
          <Link href="/pricing" className="text-sm font-medium text-indigo-700 hover:underline">
            View full plan comparison →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => {
            const latest = plan.versions[0];
            const price = latest?.prices[0];
            const invEnt = latest?.entitlements.find((e) => e.featureKey === "invoices.issued_per_month");
            const profEnt = latest?.entitlements.find((e) => e.featureKey === "business_profiles.max");
            const seatEnt = latest?.entitlements.find((e) => e.featureKey === "team.seats_max");

            return (
              <Card key={plan.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    {plan.slug === "professional" ? <Badge variant="accent">Popular</Badge> : null}
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">
                    {formatPrice(price?.unitAmountCents, price?.interval)}
                  </div>
                  <CardDescription className="mt-1 text-xs">{plan.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                      {invEnt?.isUnlimited
                        ? "Unlimited issued invoices / mo*"
                        : `${invEnt?.limitValue ?? 5} issued invoices / mo`}
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                      {profEnt?.isUnlimited
                        ? "Custom business profiles"
                        : `${profEnt?.limitValue ?? 1} business profile${profEnt?.limitValue === 1 ? "" : "s"}`}
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                      {seatEnt?.isUnlimited
                        ? "Custom team seats"
                        : `${seatEnt?.limitValue ?? 1} active seat${seatEnt?.limitValue === 1 ? "" : "s"}`}
                    </li>
                  </ul>
                  <Link
                    href={plan.slug === "starter" ? "/register" : `/contact?plan=${plan.slug}`}
                    className={`block w-full rounded-md px-3 py-2 text-center text-xs font-medium transition-colors ${
                      plan.slug === "starter"
                        ? "bg-indigo-700 text-white hover:bg-indigo-800"
                        : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    {plan.slug === "starter" ? "Start free" : "Request access / Learn more"}
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Security / Multi-currency highlights */}
        <div className="mt-14 grid gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 text-indigo-700" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">USD & EUR Separation</h3>
              <p className="mt-1 text-xs text-slate-600">
                Invoices, ledgers, and analytics keep USD and EUR strictly separated without silent conversions.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-indigo-700" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Tenant-Scoped RBAC & 2FA</h3>
              <p className="mt-1 text-xs text-slate-600">
                Workspace isolation enforced server-side with TOTP two-factor authentication and audit trails.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 text-indigo-700" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Manual Fallback Always Ready</h3>
              <p className="mt-1 text-xs text-slate-600">
                Create, edit, and issue invoices manually at any time regardless of AI availability.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
