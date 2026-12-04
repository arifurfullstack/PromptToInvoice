"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { KeyRound, Trash2 } from "lucide-react";

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  revokedAt: string | null;
  createdAt: string;
}

export default function ApiSettingsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [name, setName] = useState("");
  const [plaintextKey, setPlaintextKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/api-keys`);
    const data = await res.json();
    if (res.ok) setKeys(data.keys ?? []);
    else setError(data?.error?.message ?? "Owner permission required to manage API keys.");
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPlaintextKey(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/api-keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, scopes: ["invoices:read", "clients:read", "reports:read"] })
    });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to create key.");
    else {
      setName("");
      setPlaintextKey(data.plaintextKeyOnce);
      await load();
    }
  }

  async function handleRevoke(keyId: string) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/api-keys?keyId=${encodeURIComponent(keyId)}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">API Keys & Integrations</h1>
        <p className="text-sm text-slate-600">
          Scoped workspace API keys (stored SHA-256 hashed) and P2 integration architecture status.
        </p>
      </div>

      {error ? <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}

      {plaintextKey ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <p className="font-semibold">Copy your new API key now — it is stored hashed and will never be displayed again:</p>
          <code className="mt-2 block rounded border border-amber-300 bg-white p-2 font-mono text-xs select-all">{plaintextKey}</code>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            Generate Scoped API Key
          </CardTitle>
          <CardDescription>Default scopes: `invoices:read`, `clients:read`, `reports:read`.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex gap-2">
            <input required placeholder="Key label (e.g. ERP Read Sync)" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
            <Button type="submit">Generate Key</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Workspace API Keys ({keys.length})</CardTitle></CardHeader>
        <CardContent className="divide-y divide-slate-100 text-xs">
          {keys.length === 0 ? (
            <p className="text-slate-500">No API keys created yet.</p>
          ) : (
            keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-slate-900">{k.name} <span className="ml-2 font-mono text-slate-500">{k.keyPrefix}••••••••</span></p>
                  <p className="mt-0.5 text-slate-500">Scopes: {k.scopes.join(", ")}</p>
                </div>
                {k.revokedAt ? (
                  <Badge variant="danger">Revoked</Badge>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => void handleRevoke(k.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Phase 13 External Integrations (Feature-Flagged)</CardTitle>
          <CardDescription>Merchant Stripe Connect and accounting connectors remain gated behind provider credentials and jurisdictional approvals.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-xs">
          <Badge variant="neutral">Stripe Connect Customer Payments: P2 Flagged</Badge>
          <Badge variant="neutral">Accounting Sync (Xero / QuickBooks): P2 Roadmap</Badge>
          <Badge variant="neutral">Structured EU E-Invoicing: Country Review Gate</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
