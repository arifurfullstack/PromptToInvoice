"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { ShieldCheck, MonitorSmartphone } from "lucide-react";

interface SessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  isCurrent: boolean;
}

export default function SecuritySettingsPage() {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [setupData, setSetupData] = useState<{
    secret: string;
    otpauthUri: string;
    backupCodes: string[];
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [meRes, sessRes] = await Promise.all([
      fetch("/api/v1/auth/me"),
      fetch("/api/v1/auth/sessions")
    ]);
    const me = await meRes.json();
    const sess = await sessRes.json();
    if (me.user) setMfaEnabled(Boolean(me.user.mfaEnabled));
    if (sess.sessions) setSessions(sess.sessions);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function startMfaSetup() {
    setError(null);
    const res = await fetch("/api/v1/auth/mfa/setup", { method: "POST" });
    const data = await res.json();
    if (res.ok) setSetupData(data);
    else setError(data?.error?.message ?? "Unable to initialize 2FA.");
  }

  async function enableMfa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/v1/auth/mfa/enable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: totpCode })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Invalid code.");
      return;
    }
    setSetupData(null);
    setTotpCode("");
    setStatusMsg("Two-factor authentication is now enabled.");
    await load();
  }

  async function disableMfa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/v1/auth/mfa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: disablePassword })
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Unable to disable 2FA.");
      return;
    }
    setDisablePassword("");
    setStatusMsg("Two-factor authentication has been disabled.");
    await load();
  }

  async function revokeSession(sessionId: string) {
    await fetch(`/api/v1/auth/sessions?sessionId=${encodeURIComponent(sessionId)}`, {
      method: "DELETE"
    });
    await load();
  }

  async function revokeAllOthers() {
    await fetch("/api/v1/auth/sessions?allOthers=true", { method: "DELETE" });
    setStatusMsg("All other active sessions have been revoked.");
    await load();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Security & Sessions</h1>
        <p className="text-sm text-slate-600">
          Protect your account with RFC 6238 TOTP two-factor authentication and manage active sessions.
        </p>
      </div>

      {error ? <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}
      {statusMsg ? <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{statusMsg}</p> : null}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                Two-Factor Authentication (TOTP)
              </CardTitle>
              <CardDescription>Works with 1Password, Google Authenticator, and Authy.</CardDescription>
            </div>
            <Badge variant={mfaEnabled ? "success" : "neutral"}>
              {mfaEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!mfaEnabled && !setupData ? (
            <Button onClick={startMfaSetup}>Set up Two-Factor Authentication</Button>
          ) : null}

          {setupData ? (
            <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-xs font-medium text-slate-700">1. Add this secret key to your authenticator app:</p>
                <p className="mt-1 rounded bg-white p-2 font-mono text-xs text-slate-900 border border-slate-200 select-all">
                  {setupData.secret}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-700">2. Store your single-use backup codes safely:</p>
                <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {setupData.backupCodes.map((c) => (
                    <code key={c} className="rounded border border-slate-200 bg-white px-2 py-1 text-center text-xs">
                      {c}
                    </code>
                  ))}
                </div>
              </div>
              <form onSubmit={enableMfa} className="flex gap-2">
                <input
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                />
                <Button type="submit">Verify & Enable 2FA</Button>
              </form>
            </div>
          ) : null}

          {mfaEnabled ? (
            <form onSubmit={disableMfa} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                required
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Confirm current password to disable 2FA"
                className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <Button type="submit" variant="destructive">
                Disable 2FA
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <MonitorSmartphone className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                Active Sessions ({sessions.length})
              </CardTitle>
              <CardDescription>Server-tracked database sessions with instant revocation.</CardDescription>
            </div>
            {sessions.length > 1 ? (
              <Button variant="outline" size="sm" onClick={revokeAllOthers}>
                Revoke all other sessions
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3 text-xs">
              <div>
                <p className="font-medium text-slate-900">
                  {s.ipAddress || "Unknown IP"}{" "}
                  {s.isCurrent ? <Badge variant="success" className="ml-2">Current session</Badge> : null}
                </p>
                <p className="mt-0.5 max-w-md truncate text-slate-500">{s.userAgent || "Browser session"}</p>
              </div>
              {!s.isCurrent ? (
                <Button variant="outline" size="sm" onClick={() => void revokeSession(s.id)}>
                  Revoke
                </Button>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
