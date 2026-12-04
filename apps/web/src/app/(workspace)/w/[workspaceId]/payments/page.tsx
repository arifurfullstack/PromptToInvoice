"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, EmptyState } from "@prompttoinvoice/ui";
import { RotateCcw, AlertCircle } from "lucide-react";

interface PaymentRow {
  id: string;
  amount: string;
  currency: string;
  method: string;
  source: string;
  status: string;
  reference: string | null;
  occurredAt: string;
  allocations: { invoice: { id: string; number: string | null; client: { displayName: string } | null } }[];
}

export default function PaymentsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/payments`);
    const data = await res.json();
    if (res.ok) setPayments(data.payments ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleReverse(paymentId: string) {
    const reason = window.prompt("Enter reason for reversing this payment (min 5 characters):");
    if (!reason) return;
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/payments/${paymentId}/reverse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to reverse payment.");
    else await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payments Ledger</h1>
        <p className="text-sm text-slate-600">
          Append-only manual payment records and reversals. Ledger history is never deleted.
        </p>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {payments.length === 0 ? (
        <EmptyState
          title="No payments recorded yet"
          description="Open an issued invoice and click Record Payment to log manual bank transfers, cash, or external card settlements."
          action={
            <Button asChild>
              <Link href={`/w/${params.workspaceId}/invoices`}>View Invoices</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Method / Source</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const inv = p.allocations[0]?.invoice;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 text-slate-600">{p.occurredAt.slice(0, 10)}</td>
                      <td className="px-4 py-3 font-mono font-medium">
                        {inv ? (
                          <Link href={`/w/${params.workspaceId}/invoices/${inv.id}`} className="text-indigo-700 hover:underline">
                            {inv.number || "Invoice"}
                          </Link>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {p.method} · <span className="text-slate-500">Recorded manually</span>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {p.currency} {Number(p.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === "FINALIZED" ? "success" : "danger"}>{p.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === "FINALIZED" ? (
                          <Button variant="ghost" size="sm" onClick={() => void handleReverse(p.id)}>
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            Reverse
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
