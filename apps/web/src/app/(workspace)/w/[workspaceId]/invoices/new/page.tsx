"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { calculateInvoiceTotals } from "@prompttoinvoice/domain/calculator";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Plus, Trash2, AlertCircle } from "lucide-react";

interface LineDraft {
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  discountType: "" | "PERCENTAGE" | "FIXED";
  discountValue: string;
  taxRate: string;
  taxLabel: string;
}

export default function NewInvoicePage() {
  const params = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const [profiles, setProfiles] = useState<{ id: string; displayName: string; defaultCurrency: string }[]>([]);
  const [clients, setClients] = useState<{ id: string; displayName: string; email: string }[]>([]);
  const [catalog, setCatalog] = useState<{ id: string; name: string; unit: string; unitPrice: string; currency: string }[]>([]);
  const [taxCodes, setTaxCodes] = useState<{ id: string; code: string; label: string; rateDecimal: string }[]>([]);

  const [profileId, setProfileId] = useState("");
  const [clientId, setClientId] = useState("");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [taxMode, setTaxMode] = useState<"EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE">("EXCLUSIVE");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [publicNotes, setPublicNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([
    { description: "Consulting services", quantity: "1", unit: "hour", unitPrice: "120.00", discountType: "", discountValue: "", taxRate: "0", taxLabel: "No Tax" }
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/v1/workspaces/${params.workspaceId}/profiles`).then((r) => r.json()),
      fetch(`/api/v1/workspaces/${params.workspaceId}/clients`).then((r) => r.json()),
      fetch(`/api/v1/workspaces/${params.workspaceId}/catalog`).then((r) => r.json()),
      fetch(`/api/v1/workspaces/${params.workspaceId}/tax-codes`).then((r) => r.json())
    ]).then(([p, c, cat, t]) => {
      const pList = p.profiles ?? [];
      setProfiles(pList);
      if (pList[0]) {
        setProfileId(pList[0].id);
        setCurrency((pList[0].defaultCurrency as "USD" | "EUR") || "USD");
      }
      setClients(c.clients ?? []);
      setCatalog(cat.items ?? []);
      setTaxCodes(t.taxCodes ?? []);
    });
  }, [params.workspaceId]);

  const preview = useMemo(() => {
    try {
      return calculateInvoiceTotals({
        currency,
        taxMode,
        lines: lines.map((l, i) => ({
          sortOrder: i + 1,
          description: l.description || "Item",
          quantity: l.quantity || "0",
          unitPrice: l.unitPrice || "0",
          discountType: l.discountType || null,
          discountValue: l.discountType && l.discountValue ? l.discountValue : null,
          taxLabel: l.taxLabel || undefined,
          taxRate: l.taxRate || "0"
        }))
      });
    } catch {
      return null;
    }
  }, [currency, taxMode, lines]);

  function addLineFromCatalog(itemId: string) {
    const found = catalog.find((c) => c.id === itemId);
    if (!found) return;
    setLines((prev) => [
      ...prev,
      {
        description: found.name,
        quantity: "1",
        unit: found.unit,
        unitPrice: Number(found.unitPrice).toFixed(2),
        discountType: "",
        discountValue: "",
        taxRate: "0",
        taxLabel: "No Tax"
      }
    ]);
  }

  async function handleSave(issueImmediately: boolean) {
    setSaving(true);
    setError(null);
    try {
      const createRes = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId,
          clientId: clientId || null,
          currency,
          taxMode,
          issueDate,
          dueDate,
          publicNotes: publicNotes || null,
          internalNotes: internalNotes || null,
          lines: lines.map((l, idx) => ({
            sortOrder: idx + 1,
            description: l.description,
            quantity: l.quantity,
            unit: l.unit,
            unitPrice: l.unitPrice,
            discountType: l.discountType || null,
            discountValue: l.discountType && l.discountValue ? l.discountValue : null,
            taxLabel: l.taxLabel || null,
            taxRate: l.taxRate || "0"
          }))
        })
      });
      const created = await createRes.json();
      if (!createRes.ok) {
        setError(created?.error?.message ?? "Unable to save draft.");
        return;
      }

      const invoiceId = created.invoice.id;
      if (issueImmediately) {
        const issueRes = await fetch(
          `/api/v1/workspaces/${params.workspaceId}/invoices/${invoiceId}/issue`,
          { method: "POST" }
        );
        const issueData = await issueRes.json();
        if (!issueRes.ok) {
          setError(issueData?.error?.message ?? "Draft saved, but issuance failed.");
          router.push(`/w/${params.workspaceId}/invoices/${invoiceId}`);
          return;
        }
      }
      router.push(`/w/${params.workspaceId}/invoices/${invoiceId}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">New Invoice</h1>
          <p className="text-sm text-slate-600">
            Split-view manual editor with live Decimal.js preview and authoritative server recalculation.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={saving || !profileId} onClick={() => void handleSave(false)}>
            Save Draft
          </Button>
          <Button disabled={saving || !profileId} onClick={() => void handleSave(true)}>
            Save & Issue Invoice
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Form */}
        <div className="space-y-5 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Parties & Document Settings</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">Issuer Profile</label>
                <select
                  value={profileId}
                  onChange={(e) => setProfileId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Client</label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select client (required to issue)</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.displayName} ({c.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Tax Mode</label>
                <select
                  value={taxMode}
                  onChange={(e) => setTaxMode(e.target.value as typeof taxMode)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="EXCLUSIVE">Exclusive</option>
                  <option value="INCLUSIVE">Inclusive</option>
                  <option value="EXEMPT">Exempt (0%)</option>
                  <option value="REVERSE_CHARGE">Reverse Charge (0%)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Issue Date</label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Line Items</CardTitle>
                <div className="flex gap-2">
                  {catalog.length > 0 ? (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        addLineFromCatalog(e.target.value);
                        e.target.value = "";
                      }}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
                    >
                      <option value="">+ From Catalog</option>
                      {catalog.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.currency} {Number(c.unitPrice).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLines((prev) => [
                        ...prev,
                        { description: "", quantity: "1", unit: "hour", unitPrice: "0.00", discountType: "", discountValue: "", taxRate: "0", taxLabel: "No Tax" }
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Line
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {lines.map((line, idx) => (
                <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                  <div className="flex gap-2">
                    <input
                      required
                      placeholder="Description"
                      value={line.description}
                      onChange={(e) =>
                        setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l)))
                      }
                      className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                    {lines.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input
                      placeholder="Qty"
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, quantity: e.target.value } : l)))
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      placeholder="Unit price"
                      value={line.unitPrice}
                      onChange={(e) =>
                        setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, unitPrice: e.target.value } : l)))
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      placeholder="Tax % (e.g. 8)"
                      value={line.taxRate}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, taxRate: e.target.value, taxLabel: `Tax ${e.target.value}%` } : l))
                        )
                      }
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                    />
                    {taxCodes.length > 0 ? (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const tc = taxCodes.find((t) => t.id === e.target.value);
                          if (tc) {
                            setLines((prev) =>
                              prev.map((l, i) =>
                                i === idx ? { ...l, taxRate: Number(tc.rateDecimal).toString(), taxLabel: tc.label } : l
                              )
                            );
                          }
                        }}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="">Tax code...</option>
                        {taxCodes.map((t) => (
                          <option key={t.id} value={t.id}>{t.code} ({Number(t.rateDecimal)}%)</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        placeholder="Unit"
                        value={line.unit}
                        onChange={(e) =>
                          setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, unit: e.target.value } : l)))
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <textarea
                rows={3}
                placeholder="Public notes (visible on invoice & portal)"
                value={publicNotes}
                onChange={(e) => setPublicNotes(e.target.value)}
                className="rounded-md border border-slate-300 bg-white p-2.5 text-xs"
              />
              <textarea
                rows={3}
                placeholder="Internal notes (private to workspace)"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                className="rounded-md border border-slate-300 bg-white p-2.5 text-xs"
              />
            </CardContent>
          </Card>
        </div>

        {/* Right: Live Deterministic Preview */}
        <div className="lg:col-span-5">
          <Card className="sticky top-6">
            <CardHeader className="border-b border-slate-100">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Live Document Preview</CardTitle>
                <Badge variant="neutral">DRAFT</Badge>
              </div>
              <CardDescription>Decimal.js Policy v1.0.0 · {currency} · {taxMode}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-sm">
              {preview ? (
                <>
                  <div className="divide-y divide-slate-100 text-xs">
                    {preview.lines.map((l) => (
                      <div key={l.sortOrder} className="flex justify-between py-2">
                        <div>
                          <p className="font-medium text-slate-900">{l.description}</p>
                          <p className="text-slate-500">
                            {Number(l.quantity)} × {currency} {Number(l.unitPrice).toFixed(2)}
                          </p>
                        </div>
                        <span className="font-mono text-slate-900">{currency} {l.grossAmount}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal (Net)</span>
                      <span className="font-mono text-slate-900">{currency} {preview.subtotalAmount}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Tax</span>
                      <span className="font-mono text-slate-900">{currency} {preview.taxAmount}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                      <span>Total</span>
                      <span className="font-mono text-indigo-800">{currency} {preview.totalAmount}</span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-rose-700">Enter valid non-negative decimal quantities and prices to calculate totals.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
