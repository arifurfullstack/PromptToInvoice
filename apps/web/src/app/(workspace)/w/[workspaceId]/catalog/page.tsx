"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Plus, Archive, AlertCircle } from "lucide-react";

interface CatalogItem {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  defaultQuantity: string;
  unitPrice: string;
  currency: string;
  taxCode: { code: string; label: string; rateDecimal: string } | null;
}

interface TaxCodeOption {
  id: string;
  code: string;
  label: string;
  rateDecimal: string;
}

export default function CatalogPage() {
  const params = useParams<{ workspaceId: string }>();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [taxCodes, setTaxCodes] = useState<TaxCodeOption[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("hour");
  const [unitPrice, setUnitPrice] = useState("120.00");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [taxCodeId, setTaxCodeId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [catRes, taxRes] = await Promise.all([
      fetch(`/api/v1/workspaces/${params.workspaceId}/catalog`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/tax-codes`)
    ]);
    const catData = await catRes.json();
    const taxData = await taxRes.json();
    if (catRes.ok) setItems(catData.items ?? []);
    if (taxRes.ok) setTaxCodes(taxData.taxCodes ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/catalog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          unit,
          unitPrice,
          currency,
          taxCodeId: taxCodeId || null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to create catalog item.");
        return;
      }
      setName("");
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(itemId: string) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/catalog/${itemId}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Service & Product Catalog</h1>
          <p className="text-sm text-slate-600">
            Reusable rates stored with exact decimal precision. Editing catalog items never alters historical invoices.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Catalog Item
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
            <CardTitle className="text-base">New Service / Product</CardTitle>
            <CardDescription>Specify exact decimal unit price and currency (no silent FX conversion).</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Service name (e.g. Architecture Consulting)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  required
                  placeholder="Unit price (e.g. 120.00)"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="hour">hour</option>
                <option value="day">day</option>
                <option value="project">project</option>
                <option value="piece">piece</option>
              </select>
              <select
                value={taxCodeId}
                onChange={(e) => setTaxCodeId(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">No default tax code</option>
                {taxCodes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.label} ({Number(t.rateDecimal)}%)
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Item"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="No catalog items yet"
          description="Save your hourly consulting rates, retainers, or project deliverables for one-click invoice line entry."
          action={<Button onClick={() => setShowForm(true)}>Add Catalog Item</Button>}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {items.map((item) => (
              <div key={item.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{item.name}</span>
                    <Badge variant="neutral">{item.unit}</Badge>
                    {item.taxCode ? <Badge variant="accent">{item.taxCode.code}</Badge> : null}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-600">
                    {item.currency} {Number(item.unitPrice).toFixed(2)} / {item.unit}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void handleArchive(item.id)}>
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
