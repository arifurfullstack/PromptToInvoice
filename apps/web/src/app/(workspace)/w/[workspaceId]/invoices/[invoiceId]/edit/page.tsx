"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { AlertCircle, Plus, Trash2 } from "lucide-react";

interface LineDraft {
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  taxRate: string;
}

export default function EditDraftInvoicePage() {
  const params = useParams<{ workspaceId: string; invoiceId: string }>();
  const router = useRouter();
  const [version, setVersion] = useState(1);
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [taxMode, setTaxMode] = useState<"EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE">("EXCLUSIVE");
  const [publicNotes, setPublicNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.invoice) {
          setError("Draft not found.");
          return;
        }
        if (d.invoice.documentState !== "DRAFT") {
          router.replace(`/w/${params.workspaceId}/invoices/${params.invoiceId}`);
          return;
        }
        setVersion(d.invoice.version);
        setCurrency(d.invoice.currency);
        setTaxMode(d.invoice.taxMode);
        setPublicNotes(d.invoice.publicNotes ?? "");
        setLines(
          (d.invoice.items ?? []).map((i: { description: string; quantity: string; unit: string; unitPrice: string; taxRateDecimal: string }) => ({
            description: i.description,
            quantity: Number(i.quantity).toString(),
            unit: i.unit,
            unitPrice: Number(i.unitPrice).toFixed(2),
            taxRate: Number(i.taxRateDecimal).toString()
          }))
        );
      })
      .finally(() => setLoading(false));
  }, [params.workspaceId, params.invoiceId, router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        version,
        currency,
        taxMode,
        publicNotes: publicNotes || null,
        lines: lines.map((l, idx) => ({
          sortOrder: idx + 1,
          description: l.description,
          quantity: l.quantity,
          unit: l.unit,
          unitPrice: l.unitPrice,
          taxRate: l.taxRate || "0"
        }))
      })
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to update draft.");
      return;
    }
    router.push(`/w/${params.workspaceId}/invoices/${params.invoiceId}`);
  }

  if (loading) return <p className="text-sm text-slate-500">Loading draft...</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Edit Draft Invoice</h1>
        <p className="text-sm text-slate-600">Optimistic concurrency version: v{version}</p>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form onSubmit={handleSave} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Line Items</CardTitle>
            <CardDescription>Server recalculates all totals deterministically on save.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {lines.map((line, idx) => (
              <div key={idx} className="grid gap-2 rounded-md border border-slate-200 p-3 sm:grid-cols-12">
                <input
                  required
                  value={line.description}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l)))}
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-5"
                />
                <input
                  required
                  value={line.quantity}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, quantity: e.target.value } : l)))}
                  className="rounded border border-slate-300 px-2 py-1.5 font-mono text-xs sm:col-span-2"
                />
                <input
                  required
                  value={line.unitPrice}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, unitPrice: e.target.value } : l)))}
                  className="rounded border border-slate-300 px-2 py-1.5 font-mono text-xs sm:col-span-2"
                />
                <input
                  value={line.taxRate}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, taxRate: e.target.value } : l)))}
                  className="rounded border border-slate-300 px-2 py-1.5 font-mono text-xs sm:col-span-2"
                />
                <div className="flex justify-end sm:col-span-1">
                  {lines.length > 1 ? (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}>
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLines((prev) => [...prev, { description: "", quantity: "1", unit: "hour", unitPrice: "0.00", taxRate: "0" }])}
            >
              <Plus className="h-3.5 w-3.5" /> Add line
            </Button>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Draft Changes"}</Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
