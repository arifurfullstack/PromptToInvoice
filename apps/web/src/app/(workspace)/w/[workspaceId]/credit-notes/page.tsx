"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { AlertCircle, Plus } from "lucide-react";

interface CreditNoteRow {
  id: string;
  number: string | null;
  currency: string;
  totalAmount: string;
  reason: string;
  state: string;
  originalInvoice: { id: string; number: string | null };
}

export default function CreditNotesPage() {
  const params = useParams<{ workspaceId: string }>();
  const [creditNotes, setCreditNotes] = useState<CreditNoteRow[]>([]);
  const [issuedInvoices, setIssuedInvoices] = useState<{ id: string; number: string | null; totalAmount: string; currency: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [originalInvoiceId, setOriginalInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [cnRes, invRes] = await Promise.all([
      fetch(`/api/v1/workspaces/${params.workspaceId}/credit-notes`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/invoices?state=ISSUED`)
    ]);
    const [cnData, invData] = await Promise.all([cnRes.json(), invRes.json()]);
    if (cnRes.ok) setCreditNotes(cnData.creditNotes ?? []);
    if (invRes.ok) setIssuedInvoices(invData.invoices ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/credit-notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ originalInvoiceId, amount, reason })
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to issue credit note.");
      return;
    }
    setAmount("");
    setReason("");
    setShowForm(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Credit Notes</h1>
          <p className="text-sm text-slate-600">
            Issue immutable credit adjustments linked to issued invoices without altering original document totals.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Issue Credit Note
        </Button>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New Credit Note</CardTitle>
            <CardDescription>Reduces open receivable balance on the referenced issued invoice.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIssue} className="grid gap-3 sm:grid-cols-2">
              <select required value={originalInvoiceId} onChange={(e) => setOriginalInvoiceId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">Select issued invoice</option>
                {issuedInvoices.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.number} ({i.currency} {Number(i.totalAmount).toFixed(2)})
                  </option>
                ))}
              </select>
              <input required placeholder="Credit amount (e.g. 100.00)" value={amount} onChange={(e) => setAmount(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
              <input required minLength={5} placeholder="Reason for credit adjustment" value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2" />
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving}>{saving ? "Issuing..." : "Issue Credit Note"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {creditNotes.length === 0 ? (
        <EmptyState title="No credit notes issued" description="Credit notes let you adjust issued invoices cleanly while preserving immutable audit history." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {creditNotes.map((cn) => (
              <div key={cn.id} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-700">{cn.number}</span>
                    <span className="text-xs text-slate-500">Ref: {cn.originalInvoice.number}</span>
                    <Badge variant="accent">{cn.state}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{cn.reason}</p>
                </div>
                <span className="font-mono text-sm font-semibold text-slate-900">
                  -{cn.currency} {Number(cn.totalAmount).toFixed(2)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
