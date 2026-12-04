"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@prompttoinvoice/ui";
import { LifeBuoy } from "lucide-react";

interface TicketRow {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  messages: { id: string; body: string; authorType: string; createdAt: string }[];
}

export default function SupportPage() {
  const params = useParams<{ workspaceId: string }>();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<"general" | "billing" | "invoicing" | "technical" | "security">("general");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/support/tickets`);
    const data = await res.json();
    if (res.ok) setTickets(data.tickets ?? []);
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/support/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, category, message })
    });
    setSaving(false);
    if (res.ok) {
      setSubject("");
      setMessage("");
      await load();
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Support Tickets</h1>
        <p className="text-sm text-slate-600">Workspace-scoped support requests persisted in PostgreSQL.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LifeBuoy className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            Open a Support Request
          </CardTitle>
          <CardDescription>Support staff can inspect ticket metadata without unrestricted access to your invoices.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2" />
              <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="general">General</option>
                <option value="invoicing">Invoicing</option>
                <option value="billing">Billing</option>
                <option value="technical">Technical</option>
                <option value="security">Security</option>
              </select>
            </div>
            <textarea required rows={3} minLength={10} placeholder="Describe how we can help..." value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm" />
            <Button type="submit" disabled={saving}>{saving ? "Submitting..." : "Submit Ticket"}</Button>
          </form>
        </CardContent>
      </Card>

      {tickets.length === 0 ? (
        <EmptyState title="No support tickets" description="Your workspace has no open or past support requests." />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{t.subject}</CardTitle>
                  <div className="flex gap-1.5">
                    <Badge variant="neutral">{t.category}</Badge>
                    <Badge variant="accent">{t.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="text-xs text-slate-600">
                <p>{t.messages[0]?.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
