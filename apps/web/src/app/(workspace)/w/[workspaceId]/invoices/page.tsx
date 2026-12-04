"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, EmptyState } from "@prompttoinvoice/ui";
import { Plus, Search, Sparkles } from "lucide-react";

interface InvoiceRow {
  id: string;
  number: string | null;
  draftReference: string | null;
  currency: string;
  documentState: string;
  deliveryState: string;
  settlementState: string;
  totalAmount: string;
  amountDue: string;
  issueDate: string | null;
  dueDate: string | null;
  client: { displayName: string } | null;
  profile: { displayName: string };
}

export default function InvoicesListPage() {
  const params = useParams<{ workspaceId: string }>();
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [q, setQ] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (stateFilter) sp.set("state", stateFilter);
    if (currencyFilter) sp.set("currency", currencyFilter);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices?${sp.toString()}`);
    const data = await res.json();
    if (res.ok) setInvoices(data.invoices ?? []);
    setLoading(false);
  }, [params.workspaceId, q, stateFilter, currencyFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-600">
            Manage drafts, immutable issued invoices, delivery status, and open balances.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/w/${params.workspaceId}/ai`}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              AI Draft
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/w/${params.workspaceId}/invoices/new`}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Invoice
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by number or client..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All states</option>
          <option value="DRAFT">Draft</option>
          <option value="ISSUED">Issued</option>
          <option value="VOID">Void</option>
        </select>
        <select
          value={currencyFilter}
          onChange={(e) => setCurrencyFilter(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All currencies</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading invoices...</p>
      ) : invoices.length === 0 ? (
        <EmptyState
          title="No invoices found"
          description="Create a manual invoice or use the AI prompt composer to build your first validated draft."
          action={
            <Button asChild>
              <Link href={`/w/${params.workspaceId}/invoices/new`}>Create Invoice</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Number / Ref</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Open Balance</th>
                  <th className="px-4 py-3">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      <Link
                        href={`/w/${params.workspaceId}/invoices/${inv.id}`}
                        className="text-indigo-700 hover:underline"
                      >
                        {inv.number || inv.draftReference || "DRAFT"}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-900">{inv.client?.displayName ?? "Unassigned"}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.dueDate ? inv.dueDate.slice(0, 10) : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-900">
                      {inv.currency} {Number(inv.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">
                      {inv.currency} {Number(inv.amountDue).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge
                          variant={
                            inv.documentState === "ISSUED"
                              ? "accent"
                              : inv.documentState === "VOID"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {inv.documentState}
                        </Badge>
                        {inv.documentState === "ISSUED" ? (
                          <Badge
                            variant={
                              inv.settlementState === "PAID"
                                ? "success"
                                : inv.settlementState === "PARTIALLY_PAID"
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {inv.settlementState}
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
