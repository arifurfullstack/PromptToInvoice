import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "Features",
  description: "Explore PromptToInvoice capabilities: deterministic invoicing, AI draft proposals, multi-tenant RBAC, and receivables tracking."
};

const FEATURES = [
  {
    title: "Deterministic Financial Engine",
    status: "Available",
    desc: "All subtotals, line/document discounts, tax breakdowns, and balances use Decimal.js and PostgreSQL NUMERIC columns with documented rounding policy v1.0.0."
  },
  {
    title: "Multi-Tenant Workspaces & RBAC",
    status: "Available",
    desc: "Strict workspace boundaries, role-based access control (Owner, Admin, Finance, Member, Viewer), RFC 6238 TOTP 2FA, session revocation, and append-only audit logs."
  },
  {
    title: "Reusable Profiles, Clients & Catalog",
    status: "In Rollout (Phase 4)",
    desc: "Store legal business profiles, client directories, service rates, and confirmed tax codes—while keeping historical issued invoices immutable."
  },
  {
    title: "Natural-Language AI Draft Proposals",
    status: "In Rollout (Phase 6)",
    desc: "Describe completed work in plain language to produce validated, editable invoice drafts. AI never issues, sends, or calculates authoritative financial totals."
  },
  {
    title: "Immutable Issuance, PDF & Client Portal",
    status: "In Rollout (Phase 5 & 7)",
    desc: "Sequential invoice numbering, immutable document snapshots, A4/Letter PDF generation, transactional email delivery, and high-entropy tokenized client links."
  },
  {
    title: "Online Customer Payments & Accounting Sync",
    status: "Roadmap (P2)",
    desc: "Future merchant Stripe Connect collections, recurring invoices, quotes, and accounting integrations subject to jurisdictional approvals."
  }
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-3xl">
        <Badge variant="accent">Product Capabilities</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Everything needed for accurate service invoicing
        </h1>
        <p className="mt-3 text-base text-slate-600">
          We publish the real availability status of each capability so you know exactly what is live
          today and what is scheduled on our roadmap.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.title}>
            <CardHeader>
              <div className="mb-2">
                <Badge variant={f.status === "Available" ? "success" : "neutral"}>{f.status}</Badge>
              </div>
              <CardTitle className="text-base">{f.title}</CardTitle>
              <CardDescription className="mt-1 leading-relaxed">{f.desc}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="mt-12 flex gap-4">
        <Link
          href="/register"
          className="rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
        >
          Create a free account
        </Link>
        <Link
          href="/pricing"
          className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Compare plans
        </Link>
      </div>
    </div>
  );
}
