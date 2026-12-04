"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { ShieldAlert, AlertCircle } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Authentication failed.");
        return;
      }
      if (data.mfaRequired) {
        setMfaRequired(true);
        return;
      }
      if (!data.staffRole) {
        setError("This account does not have platform staff privileges.");
        return;
      }
      router.push("/admin");
    } finally {
      setLoading(false);
    }
  }

  async function handleMfa(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Invalid MFA code.");
        return;
      }
      if (!data.staffRole) {
        setError("This account does not have platform staff privileges.");
        return;
      }
      router.push("/admin");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center text-white">
          <ShieldAlert className="h-8 w-8 text-indigo-400" aria-hidden="true" />
          <h1 className="mt-2 text-lg font-semibold tracking-tight">Platform Staff Sign In</h1>
          <p className="mt-1 text-xs text-slate-400">
            Separate from tenant workspace accounts. MFA is required for privileged operations.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {mfaRequired ? "Staff MFA Verification" : "Staff Credentials"}
            </CardTitle>
            <CardDescription>
              {mfaRequired
                ? "Enter your 6-digit TOTP authenticator code."
                : "Sign in with an authorized platform operator account."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error ? (
              <div role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            {!mfaRequired ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="staff-email" className="block text-sm font-medium text-slate-700">
                    Staff email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="staff-password" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <input
                    id="staff-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Verifying..." : "Continue to Platform Admin"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleMfa} className="space-y-4">
                <div>
                  <label htmlFor="staff-mfa" className="block text-sm font-medium text-slate-700">
                    Authenticator code
                  </label>
                  <input
                    id="staff-mfa"
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                    placeholder="123456"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Open Console"}
                </Button>
              </form>
            )}

            <p className="mt-5 text-center text-xs text-slate-500">
              Looking for customer invoicing?{" "}
              <Link href="/login" className="font-medium text-indigo-700 hover:underline">
                Go to Workspace Login
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
