"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { FileText, ShieldCheck, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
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
        setError(data?.error?.message ?? "Unable to sign in.");
        return;
      }

      if (data.mfaRequired) {
        setMfaRequired(true);
        return;
      }

      const workspaces = data.workspaces ?? [];
      if (workspaces.length === 0) {
        router.push("/onboarding");
      } else if (workspaces.length === 1) {
        const ws = workspaces[0];
        router.push(ws.onboardingCompleted ? `/w/${ws.id}/dashboard` : "/onboarding");
      } else {
        router.push("/select-workspace");
      }
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleMfaVerify(e: React.FormEvent) {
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
        setError(data?.error?.message ?? "Invalid authenticator code.");
        return;
      }
      const workspaces = data.workspaces ?? [];
      if (workspaces.length === 0) {
        router.push("/onboarding");
      } else {
        router.push(`/w/${workspaces[0].id}/dashboard`);
      }
    } catch {
      setError("Network error while verifying 2FA.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    const res = await fetch("/api/v1/auth/google", { redirect: "manual" });
    if (res.status === 503) {
      const data = await res.json().catch(() => null);
      setError(data?.error?.message ?? "Google OAuth is not configured in this environment.");
      return;
    }
    window.location.href = "/api/v1/auth/google";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-700 text-white">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          PromptToInvoice
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{mfaRequired ? "Two-Factor Verification" : "Sign in to your account"}</CardTitle>
          <CardDescription>
            {mfaRequired
              ? "Enter the 6-digit code from your authenticator app or a backup code."
              : "Access your multi-tenant invoicing workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {!mfaRequired ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  placeholder="you@company.com"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-xs font-medium text-indigo-700 hover:text-indigo-800">
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-slate-500">Or continue with</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleGoogleSignIn}
              >
                Continue with Google
              </Button>
            </form>
          ) : (
            <form onSubmit={handleMfaVerify} className="space-y-4">
              <div>
                <label htmlFor="mfaCode" className="block text-sm font-medium text-slate-700">
                  Authenticator or backup code
                </label>
                <input
                  id="mfaCode"
                  type="text"
                  required
                  autoComplete="one-time-code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  placeholder="123456"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {loading ? "Verifying..." : "Verify & Sign in"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New to PromptToInvoice?{" "}
            <Link href="/register" className="font-medium text-indigo-700 hover:text-indigo-800">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
