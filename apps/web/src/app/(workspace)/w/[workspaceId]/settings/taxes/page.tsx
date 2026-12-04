"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Plus, Archive, AlertCircle } from "lucide-react";

interface TaxCodeItem {
  id: string;
  code: string;
  label: string;
  jurisdiction: string | null;
  mode: string;
  rateDecimal: string;
  legalNote: string | null;
}

export default function TaxSettingsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [taxCodes, setTaxCodes] = useState<TaxCodeItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [mode, setMode] = useState<"EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE">("EXCLUSIVE");
  const [rateDecimal, setRateDecimal] = useState("8.00");
  const [jurisdiction, setJurisdiction] = useState("");
  const [legalNote, setLegalNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/tax-codes`);
    const data = await res.json();
    if (res.ok) setTaxCodes(data.taxCodes ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/tax-codes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          label,
          mode,
          rateDecimal: mode === "EXEMPT" || mode === "REVERSE_CHARGE" ? "0" : rateDecimal,
          jurisdiction: jurisdiction || undefined,
          legalNote: legalNote || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to create tax code.");
        return;
      }
      setCode("");
      setLabel("");
      setJurisdiction("");
      setLegalNote("");
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(taxCodeId: string) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/tax-codes/${taxCodeId}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Tax Configuration</h1>
          <p className="text-sm text-slate-600">
            Configure seller-confirmed sales tax, VAT, exempt, and reverse-charge codes. PromptToInvoice does not infer statutory tax law automatically.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Tax Code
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
            <CardTitle className="text-base">New Seller-Confirmed Tax Code</CardTitle>
            <CardDescription>Applied to future drafts only; historical issued snapshots remain locked.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Code (e.g. VAT-20 or US-CA-8)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase"
              />
              <input
                required
                placeholder="Label (e.g. Standard VAT 20%)"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="EXCLUSIVE">Exclusive (added to net)</option>
                <option value="INCLUSIVE">Inclusive (extracted from gross)</option>
                <option value="EXEMPT">Exempt (0%)</option>
                <option value="REVERSE_CHARGE">Reverse Charge (0%)</option>
              </select>
              <input
                required
                disabled={mode === "EXEMPT" || mode === "REVERSE_CHARGE"}
                placeholder="Rate % (e.g. 20.00)"
                value={mode === "EXEMPT" || mode === "REVERSE_CHARGE" ? "0" : rateDecimal}
                onChange={(e) => setRateDecimal(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm disabled:bg-slate-100"
              />
              <input
                placeholder="Jurisdiction (optional, e.g. DE or US-NY)"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                placeholder="Required legal wording / note (optional)"
                value={legalNote}
                onChange={(e) => setLegalNote(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Tax Code"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {taxCodes.length === 0 ? (
        <EmptyState
          title="No tax codes configured"
          description="Add your applicable sales tax, VAT, or reverse-charge codes so you can select them quickly on invoice lines."
          action={<Button onClick={() => setShowForm(true)}>Add Tax Code</Button>}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {taxCodes.map((t) => (
              <div key={t.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">{t.code}</span>
                    <span className="text-sm text-slate-700">{t.label}</span>
                    <Badge variant="accent">{Number(t.rateDecimal).toFixed(2)}%</Badge>
                    <Badge variant="neutral">{t.mode}</Badge>
                  </div>
                  {t.legalNote ? <p className="mt-1 text-xs text-slate-500">{t.legalNote}</p> : null}
                </div>
                <Button variant="ghost" size="sm" onClick={() => void handleArchive(t.id)}>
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
