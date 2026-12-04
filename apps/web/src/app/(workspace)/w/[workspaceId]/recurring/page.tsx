"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Plus, Repeat } from "lucide-react";

interface ScheduleRow {
  id: string;
  name: string;
  cadence: string;
  currency: string;
  nextRunDate: string;
  isActive: boolean;
}

export default function RecurringPage() {
  const params = useParams<{ workspaceId: string }>();
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [profiles, setProfiles] = useState<{ id: string; displayName: string }[]>([]);
  const [clients, setClients] = useState<{ id: string; displayName: string }[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [cadence, setCadence] = useState<"WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY">("MONTHLY");
  const [unitPrice, setUnitPrice] = useState("1500.00");
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [nextRunDate, setNextRunDate] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [sRes, pRes, cRes] = await Promise.all([
      fetch(`/api/v1/workspaces/${params.workspaceId}/recurring`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/profiles`),
      fetch(`/api/v1/workspaces/${params.workspaceId}/clients`)
    ]);
    const [sd, pd, cd] = await Promise.all([sRes.json(), pRes.json(), cRes.json()]);
    if (sRes.ok) setSchedules(sd.schedules ?? []);
    if (pRes.ok) {
      setProfiles(pd.profiles ?? []);
      if (pd.profiles?.[0] && !profileId) setProfileId(pd.profiles[0].id);
    }
    if (cRes.ok) {
      setClients(cd.clients ?? []);
      if (cd.clients?.[0] && !clientId) setClientId(cd.clients[0].id);
    }
  }, [params.workspaceId, profileId, clientId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/recurring`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profileId,
        clientId,
        name,
        cadence,
        currency,
        nextRunDate,
        lines: [{ sortOrder: 1, description: name, quantity: "1", unit: "month", unitPrice, taxRate: "0" }]
      })
    });
    setSaving(false);
    if (res.ok) {
      setName("");
      setShowForm(false);
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Recurring Invoices</h1>
          <p className="text-sm text-slate-600">Schedule recurring retainers that automatically prepare draft invoices for review.</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Schedule
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Create Recurring Schedule</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Schedule name (e.g. Monthly Retainer)" value={name} onChange={(e) => setName(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
              <select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">Select client</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
              </select>
              <select value={cadence} onChange={(e) => setCadence(e.target.value as typeof cadence)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
              </select>
              <div className="flex gap-2">
                <input required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                <select value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>
              <input type="date" value={nextRunDate} onChange={(e) => setNextRunDate(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
              <div className="sm:col-span-2 flex gap-2">
                <Button type="submit" disabled={saving || !clientId || profiles.length === 0}>{saving ? "Saving..." : "Create Schedule"}</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {schedules.length === 0 ? (
        <EmptyState
          title="No recurring schedules"
          description="Set up weekly, monthly, or quarterly billing schedules for retainer clients."
          action={<Button onClick={() => setShowForm(true)}>New Schedule</Button>}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {schedules.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4 text-sm">
                <div className="flex items-center gap-3">
                  <Repeat className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      {s.cadence} · {s.currency} · Next run: {s.nextRunDate.slice(0, 10)}
                    </p>
                  </div>
                </div>
                <Badge variant={s.isActive ? "success" : "neutral"}>{s.isActive ? "Active" : "Paused"}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
