"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { AlertCircle, Plus, Archive } from "lucide-react";

interface ProfileItem {
  id: string;
  legalName: string;
  displayName: string;
  countryCode: string;
  contactEmail: string;
  taxId: string | null;
  defaultCurrency: string;
  defaultTaxMode: string;
  defaultPaymentTerms: number;
  isDefault: boolean;
  paymentInstructions: string | null;
}

export default function BusinessesPage() {
  const params = useParams<{ workspaceId: string }>();
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [quota, setQuota] = useState<{ used: number; limit: number | null; isUnlimited: boolean }>({
    used: 0,
    limit: 1,
    isUnlimited: false
  });
  const [planName, setPlanName] = useState("Starter");
  const [showForm, setShowForm] = useState(false);
  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  const [taxId, setTaxId] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<"USD" | "EUR">("USD");
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/profiles`);
    const data = await res.json();
    if (res.ok) {
      setProfiles(data.profiles ?? []);
      setQuota(data.quota ?? { used: 0, limit: 1, isUnlimited: false });
      setPlanName(data.planName ?? "Starter");
    }
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/profiles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          legalName,
          displayName: displayName || legalName,
          contactEmail,
          countryCode,
          taxId: taxId || undefined,
          defaultCurrency,
          paymentInstructions: paymentInstructions || undefined
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to create profile.");
        return;
      }
      setLegalName("");
      setDisplayName("");
      setContactEmail("");
      setTaxId("");
      setPaymentInstructions("");
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(profileId: string) {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/profiles/${profileId}`, {
      method: "DELETE"
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to archive profile.");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Business Profiles</h1>
          <p className="text-sm text-slate-600">
            Legal issuing entities, tax registration IDs, defaults, and payment instructions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="accent">
            {planName}: {quota.used} / {quota.isUnlimited ? "∞" : quota.limit} profile(s)
          </Badge>
          <Button size="sm" onClick={() => setShowForm(!showForm)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Profile
          </Button>
        </div>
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
            <CardTitle className="text-base">Add Business Profile</CardTitle>
            <CardDescription>Changes affect future drafts only; historical issued invoices remain immutable.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <input
                required
                placeholder="Legal business name"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                placeholder="Display / trading name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Billing contact email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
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
                <select
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value as "USD" | "EUR")}
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <input
                placeholder="Tax / VAT ID (optional)"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                placeholder="Approved payment instructions (optional)"
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Create profile"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {profiles.map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{p.displayName}</CardTitle>
                  <CardDescription>{p.legalName}</CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  {p.isDefault ? <Badge variant="accent">Default</Badge> : null}
                  <Badge variant="neutral">{p.defaultCurrency}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-600">
              <p>Email: <span className="text-slate-900">{p.contactEmail}</span> · Country: <span className="text-slate-900">{p.countryCode}</span></p>
              <p>Tax Mode: <span className="text-slate-900">{p.defaultTaxMode}</span> · Terms: <span className="text-slate-900">Net {p.defaultPaymentTerms}</span></p>
              {p.taxId ? <p>Tax ID: <span className="font-mono text-slate-900">{p.taxId}</span></p> : null}
              {!p.isDefault ? (
                <div className="pt-2">
                  <Button variant="outline" size="sm" onClick={() => void handleArchive(p.id)}>
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    Archive
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
