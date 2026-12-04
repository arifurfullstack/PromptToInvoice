import Link from "next/link";
import Decimal from "decimal.js";
import { prisma } from "@prompttoinvoice/db";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { getWorkspaceEntitlements, requireWorkspaceAccess } from "@/lib/server/tenant";
import { Plus, Sparkles, Activity } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WorkspaceDashboardPage({
  params
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  const ctx = await requireWorkspaceAccess(workspaceId);

  const [entitlements, issuedInvoices, recentInvoices, recentAudits] = await Promise.all([
    getWorkspaceEntitlements(workspaceId),
    prisma.invoice.findMany({
      where: { workspaceId, documentState: "ISSUED", isSample: false },
      select: { currency: true, totalAmount: true, amountPaid: true, amountDue: true, dueDate: true }
    }),
    prisma.invoice.findMany({
      where: { workspaceId, archivedAt: null },
      include: { client: { select: { displayName: true } } },
      orderBy: { createdAt: "desc" },
      take: 6
    }),
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 6
    })
  ]);

  const currency = ctx.workspace.defaultCurrency === "EUR" ? "EUR" : "USD";
  const nowMs = Date.now();
  let issuedSum = new Decimal(0);
  let collectedSum = new Decimal(0);
  let openSum = new Decimal(0);
  let overdueSum = new Decimal(0);

  for (const inv of issuedInvoices) {
    if (inv.currency !== currency) continue;
    issuedSum = issuedSum.plus(inv.totalAmount.toString());
    collectedSum = collectedSum.plus(inv.amountPaid.toString());
    const due = new Decimal(inv.amountDue.toString());
    openSum = openSum.plus(due);
    if (due.gt(0) && inv.dueDate && inv.dueDate.getTime() < nowMs) {
      overdueSum = overdueSum.plus(due);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {ctx.workspace.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live PostgreSQL receivables ({currency} basis) · {entitlements.planName} Plan ({entitlements.subscriptionStatus})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/w/${workspaceId}/ai`}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI Draft
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/w/${workspaceId}/invoices/new`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Invoice
            </Link>
          </Button>
        </div>
      </div>

      {/* Real Currency-Separated Financial KPIs (FR-070) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href={`/w/${workspaceId}/invoices?state=ISSUED`}>
          <Card className="transition-colors hover:border-indigo-300">
            <CardHeader className="pb-2">
              <CardDescription>Issued ({currency})</CardDescription>
              <CardTitle className="font-mono text-2xl">{currency} {issuedSum.toFixed(2)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500">Issued non-void gross total</CardContent>
          </Card>
        </Link>

        <Link href={`/w/${workspaceId}/payments`}>
          <Card className="transition-colors hover:border-indigo-300">
            <CardHeader className="pb-2">
              <CardDescription>Collected Net Cash</CardDescription>
              <CardTitle className="font-mono text-2xl text-emerald-700">{currency} {collectedSum.toFixed(2)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500">Finalized net allocations</CardContent>
          </Card>
        </Link>

        <Link href={`/w/${workspaceId}/reports`}>
          <Card className="transition-colors hover:border-indigo-300">
            <CardHeader className="pb-2">
              <CardDescription>Outstanding Open</CardDescription>
              <CardTitle className="font-mono text-2xl">{currency} {openSum.toFixed(2)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500">As-of open balance</CardContent>
          </Card>
        </Link>

        <Link href={`/w/${workspaceId}/reports`}>
          <Card className="transition-colors hover:border-indigo-300">
            <CardHeader className="pb-2">
              <CardDescription>Overdue ({currency})</CardDescription>
              <CardTitle className="font-mono text-2xl text-rose-700">{currency} {overdueSum.toFixed(2)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-500">Open balance past due date</CardContent>
          </Card>
        </Link>
      </div>

      {/* Entitlement summary & Recent Invoices */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Recent Invoices</CardTitle>
                <CardDescription>Latest drafts and issued documents.</CardDescription>
              </div>
              <Link href={`/w/${workspaceId}/invoices`} className="text-xs font-medium text-indigo-700 hover:underline">
                View all →
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentInvoices.length === 0 ? (
              <p className="text-xs text-slate-500">No invoices created yet. Click New Invoice to start.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {recentInvoices.map((inv) => (
                  <Link
                    key={inv.id}
                    href={`/w/${workspaceId}/invoices/${inv.id}`}
                    className="flex items-center justify-between py-2.5 hover:text-indigo-700"
                  >
                    <div>
                      <span className="font-mono font-semibold text-slate-900">
                        {inv.number || inv.draftReference || "DRAFT"}
                      </span>
                      <span className="ml-2 text-slate-500">{inv.client?.displayName ?? "Unassigned"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium">
                        {inv.currency} {Number(inv.totalAmount).toFixed(2)}
                      </span>
                      <Badge variant={inv.documentState === "ISSUED" ? "accent" : "neutral"}>
                        {inv.documentState}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              Workspace Entitlements & Audit
            </CardTitle>
            <CardDescription>
              Profiles: {entitlements.profiles.used}/{entitlements.profiles.isUnlimited ? "∞" : entitlements.profiles.limit} ·
              Seats: {entitlements.seats.used}/{entitlements.seats.isUnlimited ? "∞" : entitlements.seats.limit}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100 text-xs">
              {recentAudits.map((log) => (
                <li key={log.id} className="flex items-center justify-between py-2">
                  <span className="font-mono text-slate-800">{log.action}</span>
                  <time className="text-slate-400">{log.createdAt.toISOString().slice(0, 16).replace("T", " ")}</time>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
