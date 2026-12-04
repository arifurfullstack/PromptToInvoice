"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [workspaceName, setWorkspaceName] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState<"USD" | "EUR">("USD");
  const [timezone, setTimezone] = useState("UTC");
  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  const [contactEmail, setContactEmail] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [taxId, setTaxId] = useState("");
  const [defaultTaxMode, setDefaultTaxMode] = useState<"EXCLUSIVE" | "INCLUSIVE" | "EXEMPT" | "REVERSE_CHARGE">("EXCLUSIVE");
  const [defaultPaymentTerms, setDefaultPaymentTerms] = useState(30);
  const [invoiceSeries, setInvoiceSeries] = useState("INV");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceName,
          legalName: legalName || workspaceName,
          displayName: displayName || workspaceName,
          countryCode,
          contactEmail,
          streetAddress: streetAddress || undefined,
          city: city || undefined,
          postalCode: postalCode || undefined,
          taxId: taxId || undefined,
          defaultCurrency,
          timezone,
          defaultTaxMode,
          defaultPaymentTerms,
          invoiceSeries
        })
      });
      const data = await res.json();
      if (!res.ok) {
        const firstFieldErr = data?.error?.fieldErrors
          ? Object.values(data.error.fieldErrors).flat()[0]
          : null;
        setError(String(firstFieldErr || data?.error?.message || "Onboarding failed."));
        return;
      }
      router.push(`/w/${data.workspace.id}/dashboard`);
    } catch {
      setError("Network error while saving onboarding setup.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <div className="flex items-center justify-between text-xs font-medium text-indigo-700">
          <span>Step {step} of 2</span>
          <span>Starter Plan Auto-Assigned</span>
        </div>
        <CardTitle>Set up your invoicing workspace</CardTitle>
        <CardDescription>
          Configure your workspace, primary legal business profile, currency, and invoice numbering.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleComplete} className="space-y-4">
          {step === 1 ? (
            <>
              <div>
                <label htmlFor="workspaceName" className="block text-sm font-medium text-slate-700">
                  Workspace name
                </label>
                <input
                  id="workspaceName"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Northstar Advisory LLC"
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="defaultCurrency" className="block text-sm font-medium text-slate-700">
                    Default currency
                  </label>
                  <select
                    id="defaultCurrency"
                    value={defaultCurrency}
                    onChange={(e) => setDefaultCurrency(e.target.value as "USD" | "EUR")}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="USD">USD — US Dollar ($)</option>
                    <option value="EUR">EUR — Euro (€)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="timezone" className="block text-sm font-medium text-slate-700">
                    Timezone
                  </label>
                  <select
                    id="timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="America/Los_Angeles">America/Los_Angeles</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="Europe/Berlin">Europe/Berlin</option>
                  </select>
                </div>
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={workspaceName.trim().length < 2}
                onClick={() => {
                  if (!legalName.trim()) setLegalName(workspaceName.trim());
                  if (!displayName.trim()) setDisplayName(workspaceName.trim());
                  setStep(2);
                }}
              >
                Continue to Business Profile
              </Button>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="legalName" className="block text-sm font-medium text-slate-700">
                    Legal business name
                  </label>
                  <input
                    id="legalName"
                    required
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="displayName" className="block text-sm font-medium text-slate-700">
                    Trading / display name
                  </label>
                  <input
                    id="displayName"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contactEmail" className="block text-sm font-medium text-slate-700">
                    Billing contact email
                  </label>
                  <input
                    id="contactEmail"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="billing@company.com"
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="countryCode" className="block text-sm font-medium text-slate-700">
                    Country (ISO-2)
                  </label>
                  <select
                    id="countryCode"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="US">US — United States</option>
                    <option value="DE">DE — Germany</option>
                    <option value="FR">FR — France</option>
                    <option value="NL">NL — Netherlands</option>
                    <option value="GB">GB — United Kingdom</option>
                    <option value="IE">IE — Ireland</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="taxId" className="block text-sm font-medium text-slate-700">
                    Tax / VAT ID (optional)
                  </label>
                  <input
                    id="taxId"
                    value={taxId}
                    onChange={(e) => setTaxId(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="defaultTaxMode" className="block text-sm font-medium text-slate-700">
                    Default tax mode
                  </label>
                  <select
                    id="defaultTaxMode"
                    value={defaultTaxMode}
                    onChange={(e) => setDefaultTaxMode(e.target.value as typeof defaultTaxMode)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="EXCLUSIVE">Tax Exclusive</option>
                    <option value="INCLUSIVE">Tax Inclusive</option>
                    <option value="EXEMPT">Tax Exempt</option>
                    <option value="REVERSE_CHARGE">Reverse Charge</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="invoiceSeries" className="block text-sm font-medium text-slate-700">
                    Invoice prefix
                  </label>
                  <input
                    id="invoiceSeries"
                    required
                    value={invoiceSeries}
                    onChange={(e) => setInvoiceSeries(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="streetAddress" className="block text-sm font-medium text-slate-700">
                    Street (optional)
                  </label>
                  <input
                    id="streetAddress"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                    City (optional)
                  </label>
                  <input
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="postalCode" className="block text-sm font-medium text-slate-700">
                    Postal code (optional)
                  </label>
                  <input
                    id="postalCode"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="defaultPaymentTerms" className="block text-sm font-medium text-slate-700">
                    Payment terms (days)
                  </label>
                  <input
                    id="defaultPaymentTerms"
                    type="number"
                    min={0}
                    max={365}
                    value={defaultPaymentTerms}
                    onChange={(e) => setDefaultPaymentTerms(Number(e.target.value))}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Saving workspace..." : "Complete Setup & Open Dashboard"}
                </Button>
              </div>
            </>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
