"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Plus, Search, Archive, AlertCircle } from "lucide-react";

interface ClientItem {
  id: string;
  clientType: string;
  legalName: string;
  displayName: string;
  email: string;
  countryCode: string | null;
  defaultCurrency: string;
  paymentTerms: number | null;
  _count: { invoices: number };
}

export default function ClientsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [clientType, setClientType] = useState<"COMPANY" | "INDIVIDUAL">("COMPANY");
  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<"USD" | "EUR">("USD");
  const [countryCode, setCountryCode] = useState("US");
  const [paymentTerms, setPaymentTerms] = useState("30");
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (search = "") => {
    const query = search ? `?q=${encodeURIComponent(search)}` : "";
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/clients${query}`);
    const data = await res.json();
    if (res.ok) setClients(data.clients ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load(q);
  }, [load, q]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setWarning(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientType,
          legalName,
          displayName: displayName || legalName,
          email,
          defaultCurrency,
          countryCode,
          paymentTerms: paymentTerms ? Number(paymentTerms) : undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to create client.");
        return;
      }
      if (data.duplicateSuggestions?.length > 0) {
        setWarning(`Client created. Note: ${data.duplicateSuggestions.length} existing client(s) share a similar name or email.`);
      }
      setLegalName("");
      setDisplayName("");
      setEmail("");
      setShowForm(false);
      await load(q);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(clientId: string) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/clients/${clientId}`, { method: "DELETE" });
    await load(q);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Clients</h1>
          <p className="text-sm text-slate-600">
            Reusable customer records scoped to this workspace. Archiving preserves historical invoice snapshots.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Client
        </Button>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {warning ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {warning}
        </div>
      ) : null}

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New Client</CardTitle>
            <CardDescription>Clients are customers of this workspace and never see other tenants.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <select
                value={clientType}
                onChange={(e) => setClientType(e.target.value as "COMPANY" | "INDIVIDUAL")}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="COMPANY">Company</option>
                <option value="INDIVIDUAL">Individual</option>
              </select>
              <input
                required
                placeholder="Legal name (e.g. Acme Corp)"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                placeholder="Display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Accounts payable email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value as "USD" | "EUR")}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="US">US</option>
                  <option value="DE">DE</option>
                  <option value="FR">FR</option>
                  <option value="NL">NL</option>
                  <option value="GB">GB</option>
                </select>
              </div>
              <input
                type="number"
                min={0}
                max={365}
                placeholder="Payment terms (days)"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Client"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search clients by name or email..."
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
        />
      </div>

      {clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Add your first client so you can reuse billing addresses, emails, and currencies on invoices."
          action={<Button onClick={() => setShowForm(true)}>Add Client</Button>}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {clients.map((c) => (
              <div key={c.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{c.displayName}</span>
                    <Badge variant="neutral">{c.clientType}</Badge>
                    <Badge variant="accent">{c.defaultCurrency}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {c.email} · {c._count.invoices} invoice(s) {c.paymentTerms ? `· Net ${c.paymentTerms}` : ""}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void handleArchive(c.id)}>
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  Archive
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
