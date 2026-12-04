"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export default function WorkspaceSettingsPage() {
  const params = useParams<{ workspaceId: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<"USD" | "EUR">("USD");
  const [timezone, setTimezone] = useState("UTC");
  const [role, setRole] = useState("VIEWER");
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/workspaces/${params.workspaceId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.workspace) {
          setName(d.workspace.name);
          setDefaultCurrency(d.workspace.defaultCurrency);
          setTimezone(d.workspace.timezone);
          setRole(d.role);
        }
      });
  }, [params.workspaceId]);

  const isOwner = role === "OWNER";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, defaultCurrency, timezone })
    });
    setSaving(false);
    setStatus(res.ok ? "Workspace settings updated." : "Permission denied or validation failed.");
  }

  async function handleArchive() {
    if (!window.confirm("Archive this workspace? Historical records are retained, but workspace access is disabled.")) {
      return;
    }
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}`, { method: "DELETE" });
    if (res.ok) router.push("/select-workspace");
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Workspace Settings</h1>
        <p className="text-sm text-slate-600">Only workspace owners can modify tenant-wide configuration.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">General Configuration</CardTitle>
          <CardDescription>Default currency and timezone for new business profiles and drafts.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {status ? <p className="text-sm font-medium text-indigo-700">{status}</p> : null}
            <div>
              <label htmlFor="wsName" className="block text-sm font-medium text-slate-700">Workspace name</label>
              <input
                id="wsName"
                disabled={!isOwner}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="currency" className="block text-sm font-medium text-slate-700">Default currency</label>
                <select
                  id="currency"
                  disabled={!isOwner}
                  value={defaultCurrency}
                  onChange={(e) => setDefaultCurrency(e.target.value as "USD" | "EUR")}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <div>
                <label htmlFor="tz" className="block text-sm font-medium text-slate-700">Timezone</label>
                <select
                  id="tz"
                  disabled={!isOwner}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="Europe/Berlin">Europe/Berlin</option>
                </select>
              </div>
            </div>
            {isOwner ? (
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save workspace settings"}
              </Button>
            ) : (
              <p className="text-xs text-slate-500">Read-only view ({role} role).</p>
            )}
          </form>
        </CardContent>
      </Card>

      {isOwner ? (
        <Card className="border-rose-200">
          <CardHeader>
            <CardTitle className="text-base text-rose-800">Archive Workspace</CardTitle>
            <CardDescription>
              Archiving disables workspace access while preserving mandatory fiscal and audit records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={handleArchive}>
              Archive Workspace
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
