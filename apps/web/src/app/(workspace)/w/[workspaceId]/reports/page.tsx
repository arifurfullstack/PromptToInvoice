"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { Download } from "lucide-react";

interface ReportData {
  currency: string;
  generatedAt: string;
  basis: string;
  summary: {
    invoiceCount: number;
    issuedTotal: string;
    collectedNet: string;
    outstandingOpen: string;
    overdueAmount: string;
  };
  aging: {
    current: string;
    days1to30: string;
    days31to60: string;
    days61to90: string;
    days90plus: string;
  };
}

export default function ReportsPage() {
  const params = useParams<{ workspaceId: string }>();
  const [currency, setCurrency] = useState<"USD" | "EUR">("USD");
  const [report, setReport] = useState<ReportData | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/reports?currency=${currency}`);
    const data = await res.json();
    if (res.ok) setReport(data);
  }, [params.workspaceId, currency]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Reports & Aging</h1>
          <p className="text-sm text-slate-600">
            Real PostgreSQL receivables summary separated strictly by currency (no silent FX).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "EUR")}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
          <Button asChild size="sm" variant="outline">
            <a href={`/api/v1/workspaces/${params.workspaceId}/reports?currency=${currency}&format=csv`}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </a>
          </Button>
        </div>
      </div>

      {report ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Issued ({report.currency})</CardDescription>
                <CardTitle className="font-mono text-2xl">{report.currency} {report.summary.issuedTotal}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">{report.summary.invoiceCount} issued invoice(s)</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Collected Net Cash</CardDescription>
                <CardTitle className="font-mono text-2xl text-emerald-700">{report.currency} {report.summary.collectedNet}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">Finalized net allocations</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Outstanding Open</CardDescription>
                <CardTitle className="font-mono text-2xl">{report.currency} {report.summary.outstandingOpen}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">As-of snapshot</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Overdue</CardDescription>
                <CardTitle className="font-mono text-2xl text-rose-700">{report.currency} {report.summary.overdueAmount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">Past due date</CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Accounts Receivable Aging Buckets</CardTitle>
                  <CardDescription>{report.basis}</CardDescription>
                </div>
                <Badge variant="neutral">{report.currency}</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-5 text-center">
              {[
                { label: "Current", val: report.aging.current },
                { label: "1–30 Days", val: report.aging.days1to30 },
                { label: "31–60 Days", val: report.aging.days31to60 },
                { label: "61–90 Days", val: report.aging.days61to90 },
                { label: "90+ Days", val: report.aging.days90plus }
              ].map((b) => (
                <div key={b.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{b.label}</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                    {report.currency} {b.val}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : (
        <p className="text-sm text-slate-500">Loading report...</p>
      )}
    </div>
  );
}
