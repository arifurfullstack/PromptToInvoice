"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { CheckCircle2, AlertCircle } from "lucide-react";

function ContactFormInner() {
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get("plan");
  const initialTopic =
    initialPlan === "professional" || initialPlan === "business" || initialPlan === "enterprise"
      ? initialPlan
      : "general";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [topic, setTopic] = useState(initialTopic);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ referenceId: string; message: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company: company || undefined, topic, message })
      });
      const data = await res.json();
      if (!res.ok) {
        const firstErr = data?.error?.fieldErrors
          ? Object.values(data.error.fieldErrors).flat()[0]
          : null;
        setError(String(firstErr || data?.error?.message || "Unable to submit inquiry."));
        return;
      }
      setSubmitted({ referenceId: data.referenceId, message: data.message });
    } catch {
      setError("Network error while submitting your inquiry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Badge variant="accent">Contact & Inquiries</Badge>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">Get in touch</h1>
      <p className="mt-2 text-sm text-slate-600">
        Questions about PromptToInvoice plans, enterprise contracts, or security? Submit an inquiry
        below.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-base">Send an inquiry</CardTitle>
          <CardDescription>Rate-limited and persisted directly to our backend.</CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Inquiry recorded</p>
                <p className="mt-1 text-xs">{submitted.message}</p>
                <p className="mt-2 font-mono text-xs text-emerald-800">Ref: {submitted.referenceId}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700">Name</label>
                  <input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700">Work email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-company" className="block text-sm font-medium text-slate-700">Company (optional)</label>
                  <input
                    id="contact-company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="contact-topic" className="block text-sm font-medium text-slate-700">Topic</label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="general">General question</option>
                    <option value="professional">Professional plan</option>
                    <option value="business">Business plan</option>
                    <option value="enterprise">Enterprise inquiry</option>
                    <option value="security">Security & privacy</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700">Message</label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  minLength={10}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" disabled={loading}>
                {loading ? "Submitting..." : "Submit inquiry"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Loading...</div>}>
      <ContactFormInner />
    </Suspense>
  );
}
