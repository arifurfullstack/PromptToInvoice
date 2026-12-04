"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { AlertCircle } from "lucide-react";

interface BillingState {
  stripeConfigured: boolean;
  entitlements: {
    planName: string;
    planSlug: string;
    subscriptionStatus: string;
    seats: { used: number; limit: number | null; isUnlimited: boolean };
    profiles: { used: number; limit: number | null; isUnlimited: boolean };
    invoicesPerMonth: { limit: number | null; isUnlimited: boolean };
    aiGenerationsPerMonth: { limit: number | null; isUnlimited: boolean };
  };
  subscription: {
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
}

export default function BillingSettingsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [billing, setBilling] = useState<BillingState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/workspaces/${params.workspaceId}/billing`)
      .then((r) => r.json())
      .then((d) => setBilling(d));
  }, [params.workspaceId]);

  async function startUpgrade(planSlug: "professional" | "business") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/billing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to start checkout.");
        return;
      }
      if (data.checkoutUrl) window.location.href = data.checkoutUrl;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Subscription & Billing</h1>
        <p className="text-sm text-slate-600">
          SaaS subscription entitlements are verified via signed Stripe Billing webhooks.
        </p>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {billing ? (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{billing.entitlements.planName} Plan</CardTitle>
                  <CardDescription>
                    Period ends: {billing.subscription?.currentPeriodEnd?.slice(0, 10) ?? "UTC monthly reset"}
                  </CardDescription>
                </div>
                <Badge variant="success">{billing.entitlements.subscriptionStatus}</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded border border-slate-200 p-3">
                <p className="text-slate-500">Issued Invoices / Month</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {billing.entitlements.invoicesPerMonth.isUnlimited ? "Unlimited*" : billing.entitlements.invoicesPerMonth.limit}
                </p>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <p className="text-slate-500">AI Generations / Month</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {billing.entitlements.aiGenerationsPerMonth.isUnlimited ? "Custom" : billing.entitlements.aiGenerationsPerMonth.limit}
                </p>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <p className="text-slate-500">Business Profiles</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {billing.entitlements.profiles.used} / {billing.entitlements.profiles.isUnlimited ? "∞" : billing.entitlements.profiles.limit}
                </p>
              </div>
              <div className="rounded border border-slate-200 p-3">
                <p className="text-slate-500">Team Seats</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {billing.entitlements.seats.used} / {billing.entitlements.seats.isUnlimited ? "∞" : billing.entitlements.seats.limit}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Upgrade Plan</CardTitle>
              <CardDescription>
                {billing.stripeConfigured
                  ? "Hosted Stripe Checkout — card numbers are never stored by PromptToInvoice."
                  : "Stripe credentials are not configured in this environment (BLOCKED until STRIPE_SECRET_KEY is set)."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button disabled={busy} onClick={() => void startUpgrade("professional")}>
                Upgrade to Professional ($15/mo)
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => void startUpgrade("business")}>
                Upgrade to Business ($39/mo)
              </Button>
            </CardContent>
          </Card>
        </>
      ) : (
        <p className="text-sm text-slate-500">Loading billing details...</p>
      )}
    </div>
  );
}
