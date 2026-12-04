"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Sparkles, AlertCircle } from "lucide-react";

const SAMPLE_PROMPTS = [
  "Invoice Acme Corp for 10 hours of architecture consulting at $120/hr, due in 30 days.",
  "Bill Berlin Studio €1,500 for Q4 design retainer, net 15."
];

export default function AiWorkspacePage() {
  const params = useParams<{ workspaceId: string }>();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    calculation: { currency: string; subtotalAmount: string; taxAmount: string; totalAmount: string };
    proposal: { clarifyingQuestions: string[]; assumptions: string[] };
  } | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/ai/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to generate AI draft.");
        return;
      }
      setResult(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">AI Invoice Draft Composer</h1>
          <p className="text-sm text-slate-600">
            Describe your work naturally to generate a validated draft proposal. Server Decimal.js computes all totals.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/w/${params.workspaceId}/invoices/new`}>Use Manual Editor</Link>
        </Button>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p>{error}</p>
            <Link href={`/w/${params.workspaceId}/invoices/new`} className="mt-1 inline-block text-xs font-medium text-indigo-700 underline">
              Create invoice manually instead →
            </Link>
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            Prompt Composer
          </CardTitle>
          <CardDescription>AI never issues, sends, or modifies paid invoices autonomously.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setPrompt(sp)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
              >
                {sp.slice(0, 56)}...
              </button>
            ))}
          </div>

          <form onSubmit={handleGenerate} className="space-y-3">
            <textarea
              required
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: Invoice Acme Corp for 10 hours of consulting at $120 per hour, due in 30 days."
              className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm"
            />
            <Button type="submit" disabled={loading}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {loading ? "Generating validated draft..." : "Generate Draft Proposal"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Validated Draft Proposal</CardTitle>
              <Badge variant="success">Server Calculated</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Total: <strong className="font-mono">{result.calculation.currency} {result.calculation.totalAmount}</strong>
            </p>
            {result.proposal.clarifyingQuestions.length > 0 ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">Clarifications needed before issuance:</p>
                <ul className="mt-1 list-disc pl-4">
                  {result.proposal.clarifyingQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
