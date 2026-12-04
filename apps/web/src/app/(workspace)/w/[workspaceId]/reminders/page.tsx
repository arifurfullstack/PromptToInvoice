"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { Bell, Plus } from "lucide-react";

interface RuleItem {
  id: string;
  name: string;
  daysOffset: number;
  timezone: string;
  isEnabled: boolean;
}

export default function RemindersPage() {
  const params = useParams<{ workspaceId: string }>();
  const [rules, setRules] = useState<RuleItem[]>([]);
  const [name, setName] = useState("7 days overdue follow-up");
  const [daysOffset, setDaysOffset] = useState("7");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/reminders`);
    const data = await res.json();
    if (res.ok) setRules(data.rules ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/reminders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, daysOffset: Number(daysOffset), isEnabled: true })
    });
    setSaving(false);
    if (res.ok) {
      setName("");
      await load();
    }
  }

  async function handleToggle(ruleId: string, isEnabled: boolean) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/reminders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ruleId, isEnabled })
    });
    await load();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payment Reminders</h1>
        <p className="text-sm text-slate-600">
          Opt-in reminder schedules for issued unpaid invoices. Automatically suppressed on paid or voided invoices.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Reminder Schedule</CardTitle>
          <CardDescription>Use negative days (e.g. -3) for before due date, 0 for due date, positive (e.g. 7) for overdue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Rule name" className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
            <input required type="number" min={-30} max={180} value={daysOffset} onChange={(e) => setDaysOffset(e.target.value)} className="w-28 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
            <Button type="submit" disabled={saving}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Rule
            </Button>
          </form>
        </CardContent>
      </Card>

      {rules.length === 0 ? (
        <EmptyState title="No reminder rules configured" description="Payment reminders are strictly opt-in. Add a schedule above to enable automated nudges." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-4 text-sm">
                <div className="flex items-center gap-3">
                  <Bell className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-slate-900">{r.name}</p>
                    <p className="text-xs text-slate-500">
                      {r.daysOffset === 0 ? "On due date" : r.daysOffset < 0 ? `${Math.abs(r.daysOffset)} day(s) before due` : `${r.daysOffset} day(s) after due`} · {r.timezone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.isEnabled ? "success" : "neutral"}>{r.isEnabled ? "Active" : "Paused"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => void handleToggle(r.id, !r.isEnabled)}>
                    {r.isEnabled ? "Pause" : "Enable"}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
