"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { AlertCircle, UserPlus, Trash2 } from "lucide-react";

interface MemberItem {
  id: string;
  userId: string;
  role: string;
  status: string;
  name: string;
  email: string;
}

interface InviteItem {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
}

export default function TeamPage() {
  const params = useParams<{ workspaceId: string }>();
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [invitations, setInvitations] = useState<InviteItem[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>("VIEWER");
  const [seats, setSeats] = useState<{ used: number; limit: number | null; isUnlimited: boolean }>({
    used: 1,
    limit: 1,
    isUnlimited: false
  });
  const [planName, setPlanName] = useState("Starter");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "FINANCE" | "MEMBER" | "VIEWER">("MEMBER");
  const [devInviteUrl, setDevInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/members`);
    const data = await res.json();
    if (res.ok) {
      setMembers(data.members ?? []);
      setInvitations(data.invitations ?? []);
      setCurrentUserRole(data.currentUserRole ?? "VIEWER");
      setSeats(data.seats ?? { used: 1, limit: 1, isUnlimited: false });
      setPlanName(data.planName ?? "Starter");
    }
  }, [params.workspaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  const canManage = currentUserRole === "OWNER" || currentUserRole === "ADMIN";

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);
    setDevInviteUrl(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to send invitation.");
        return;
      }
      setInviteEmail("");
      setMessage("Invitation created.");
      if (data.devInviteUrl) setDevInviteUrl(data.devInviteUrl);
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(membershipId: string, role: string) {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/members/${membershipId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to update role.");
      return;
    }
    await load();
  }

  async function handleRemoveMember(membershipId: string) {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/members/${membershipId}`, {
      method: "DELETE"
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to remove member.");
      return;
    }
    await load();
  }

  async function handleRevokeInvite(invitationId: string) {
    await fetch(`/api/v1/workspaces/${params.workspaceId}/invitations/${invitationId}`, {
      method: "DELETE"
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Team & Access Control</h1>
          <p className="text-sm text-slate-600">
            Manage workspace members, invitations, and server-enforced RBAC roles.
          </p>
        </div>
        <Badge variant="accent">
          {planName}: {seats.used} / {seats.isUnlimited ? "∞" : seats.limit} seat(s) used
        </Badge>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {message ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p>{message}</p>
          {devInviteUrl ? (
            <p className="mt-1 text-xs break-all">
              Dev Invite URL: <span className="font-mono underline">{devInviteUrl}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invite team member</CardTitle>
            <CardDescription>
              Invitations expire after 7 days and reserve a seat according to your subscription entitlements.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row">
              <input
                id="inviteEmail"
                name="inviteEmail"
                type="email"
                required
                autoComplete="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <select
                id="inviteRole"
                name="inviteRole"
                aria-label="Member role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as typeof inviteRole)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ADMIN">Admin</option>
                <option value="FINANCE">Finance</option>
                <option value="MEMBER">Member</option>
                <option value="VIEWER">Viewer</option>
              </select>
              <Button type="submit" disabled={submitting}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Sending..." : "Invite"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active Members ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {members.map((m) => (
              <div key={m.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {canManage && m.role !== "OWNER" ? (
                    <>
                      <select
                        aria-label={`Role for ${m.name}`}
                        value={m.role}
                        onChange={(e) => void handleRoleChange(m.id, e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="FINANCE">FINANCE</option>
                        <option value="MEMBER">MEMBER</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                      <Button variant="ghost" size="sm" onClick={() => void handleRemoveMember(m.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                      </Button>
                    </>
                  ) : (
                    <Badge variant={m.role === "OWNER" ? "accent" : "neutral"}>{m.role}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Invitations ({invitations.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{inv.email}</p>
                  <p className="text-xs text-slate-500">
                    Role: {inv.role} · Expires {inv.expiresAt.slice(0, 10)}
                  </p>
                </div>
                {canManage ? (
                  <Button variant="outline" size="sm" onClick={() => void handleRevokeInvite(inv.id)}>
                    Revoke
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
