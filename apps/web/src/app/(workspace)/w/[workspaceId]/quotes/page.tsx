"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Plus, ArrowRightLeft } from "lucide-react";

interface QuoteRow {
  id: string;
  quoteNumber: string;
  title: string;
  currency: string;
  status: string;
  totalAmount: string;
  convertedInvoiceId: string | null;
}

export default function QuotesPage() {
  const params = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [profiles, setProfiles] = useState<{ id: string; displayName: string }[]>([]);
  const [clients, setClients] = useState<{ id: string; displayName: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("Consulting engagement");
  const [unitPrice, setUnitPrice] = useState("1500.00");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [qRes, pRes, cRes] = await Promise.all([
      fetch(`/api/v1/workspaces/${params.workspaceId}/quotes`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/profiles`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/clients`)
    ]);
    const [qd, pd, cd] = await Promise.all([qRes.json(), pRes.json(), cRes.json()]);
    if (qRes.ok) setQuotes(qd.quotes ?? []);
    if (pRes.ok) {
      setProfiles(pd.profiles ?? []);
      if (pd.profiles?.[0] && !profileId) setProfileId(pd.profiles[0].id);
    }
    if (cRes.ok) setClients(cd.clients ?? []);
  }, [params.workspaceId, profileId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profileId,
        clientId: clientId || null,
        title,
        currency,
        lines: [{ sortOrder: 1, description, quantity: "1", unit: "project", unitPrice, taxRate: "0" }]
      })
    });
    setSaving(false);
    if (res.ok) {
      setTitle("");
      setShowForm(false);
      await load();
    }
  }

  async function handleConvert(quoteId: string) {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/quotes/${quoteId}/convert`, { method: "POST" });
    const data = await res.json();
    if (res.ok && data.invoice?.id) {
      router.push(`/w/${params.workspaceId}/invoices/${data.invoice.id}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Quotes & Estimates</h1>
          <p className="text-sm text-slate-600">Create client estimates and convert approved quotes directly into draft invoices.</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Quote
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Create Quote</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Quote title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">Optional client</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
              </select>
              <input required placeholder="Scope description" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
              <div className="flex gap-2">
                <input required placeholder="Amount" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                <select value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving || profiles.length === 0}>{saving ? "Saving..." : "Save Quote"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {quotes.length === 0 ? (
        <EmptyState
          title="No quotes yet"
          description="Send formal project estimates and convert accepted quotes into draft invoices with one click."
          action={<Button onClick={() => setShowForm(true)}>Create Quote</Button>}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {quotes.map((q) => (
              <div key={q.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-700">{q.quoteNumber}</span>
                    <span className="text-sm font-medium text-slate-900">{q.title}</span>
                    <Badge variant={q.status === "CONVERTED" ? "success" : "neutral"}>{q.status}</Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-600">{q.currency} {Number(q.totalAmount).toFixed(2)}</p>
                </div>
                {q.status !== "CONVERTED" ? (
                  <Button size="sm" variant="outline" onClick={() => void handleConvert(q.id)}>
                    <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Convert to Invoice Draft
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
