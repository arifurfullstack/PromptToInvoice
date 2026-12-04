"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Building2, Plus } from "lucide-react";

interface WorkspaceItem {
  id: string;
  name: string;
  role: string;
  defaultCurrency: string;
  entitlements: { planName: string };
}

export default function SelectWorkspacePage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newCurrency, setNewCurrency] = useState<"USD" | "EUR">("USD");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/workspaces")
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        setWorkspaces(data.workspaces ?? []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, defaultCurrency: newCurrency })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to create workspace.");
        return;
      }
      router.push(`/w/${data.workspace.id}/dashboard`);
    } catch {
      setError("Network error while creating workspace.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Select a workspace</CardTitle>
          <CardDescription>Choose an active tenant workspace or create a new one.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <p className="text-sm text-slate-600">Loading workspaces...</p>
          ) : workspaces.length === 0 ? (
            <div className="space-y-3 text-center">
              <p className="text-sm text-slate-600">You do not belong to any workspaces yet.</p>
              <Button asChild>
                <Link href="/onboarding">Start guided onboarding</Link>
              </Button>
            </div>
          ) : (
            workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/w/${ws.id}/dashboard`}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-white p-3.5 transition-colors hover:border-indigo-300 hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <Building2 className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{ws.name}</p>
                    <p className="text-xs text-slate-500">
                      {ws.entitlements.planName} · {ws.defaultCurrency}
                    </p>
                  </div>
                </div>
                <Badge variant="neutral">{ws.role}</Badge>
              </Link>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create a new workspace</CardTitle>
          <CardDescription>Each workspace has isolated tenants, profiles, clients, and subscription billing.</CardDescription>
        </CardHeader>
        <CardContent>
          {error ? <p className="mb-3 text-sm text-rose-700">{error}</p> : null}
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              required
              minLength={2}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New agency or company name"
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value as "USD" | "EUR")}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
              <Button type="submit" className="flex-1" disabled={creating}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {creating ? "Creating..." : "Create workspace"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
