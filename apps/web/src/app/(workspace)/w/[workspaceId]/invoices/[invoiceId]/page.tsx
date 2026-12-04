"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { CheckCircle2, Copy, Link2, Send, Ban, DollarSign, Printer, AlertCircle } from "lucide-react";

interface InvoiceDetail {
  id: string;
  number: string | null;
  draftReference: string | null;
  currency: string;
  taxMode: string;
  documentState: string;
  deliveryState: string;
  settlementState: string;
  issueDate: string | null;
  dueDate: string | null;
  subtotalAmount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  amountPaid: string;
  amountDue: string;
  publicNotes: string | null;
  internalNotes: string | null;
  paymentInstructions: string | null;
  profile: { legalName: string; contactEmail: string };
  client: { legalName: string; email: string } | null;
  items: { id: string; description: string; quantity: string; unit: string; unitPrice: string; netAmount: string; taxAmount: string; grossAmount: string }[];
  events: { id: string; eventType: string; occurredAt: string }[];
  paymentAllocations: { id: string; amount: string; payment: { id: string; method: string; status: string; occurredAt: string; reference: string | null } }[];
}

export default function InvoiceDetailPage() {
  const params = useParams<{ workspaceId: string; invoiceId: string }>();
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<"BANK_TRANSFER" | "CASH" | "CARD" | "OTHER">("BANK_TRANSFER");
  const [payRef, setPayRef] = useState("");
  const [showPay, setShowPay] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}`);
    const data = await res.json();
    if (res.ok) {
      setInvoice(data.invoice);
      setPayAmount(Number(data.invoice.amountDue).toFixed(2));
    } else {
      setError(data?.error?.message ?? "Invoice not found.");
    }
  }, [params.workspaceId, params.invoiceId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleIssue() {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/issue`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Issue failed.");
    else {
      setStatusMsg(`Issued as ${data.invoice.number}. Snapshot is now immutable.`);
      await load();
    }
  }

  async function handleDuplicate() {
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/duplicate`, { method: "POST" });
    const data = await res.json();
    if (res.ok) router.push(`/w/${params.workspaceId}/invoices/${data.invoice.id}`);
  }

  async function handleVoid() {
    const reason = window.prompt("Enter reason for voiding this issued invoice (min 5 chars):");
    if (!reason) return;
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/void`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to void invoice.");
    else {
      setStatusMsg("Invoice voided.");
      await load();
    }
  }

  async function handleCreateShareLink() {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/share`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to create share link.");
    else setShareUrl(data.shareUrl);
  }

  async function handleSendEmail() {
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to queue email.");
    else {
      setStatusMsg(data.message);
      await load();
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice) return;
    setError(null);
    const res = await fetch(`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: payAmount,
        currency: invoice.currency,
        occurredAt: new Date().toISOString().slice(0, 10),
        method: payMethod,
        reference: payRef || null
      })
    });
    const data = await res.json();
    if (!res.ok) setError(data?.error?.message ?? "Unable to record payment.");
    else {
      setShowPay(false);
      setPayRef("");
      setStatusMsg("Manual payment recorded and balance recalculated.");
      await load();
    }
  }

  if (!invoice) {
    return <p className="text-sm text-slate-600">{error ?? "Loading invoice..."}</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-mono text-2xl font-semibold text-slate-900">
              {invoice.number || invoice.draftReference || "DRAFT INVOICE"}
            </h1>
            <Badge variant={invoice.documentState === "ISSUED" ? "accent" : invoice.documentState === "VOID" ? "danger" : "neutral"}>
              {invoice.documentState}
            </Badge>
            {invoice.documentState === "ISSUED" ? (
              <Badge variant={invoice.settlementState === "PAID" ? "success" : "warning"}>
                {invoice.settlementState}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Issuer: {invoice.profile.legalName} · Client: {invoice.client?.legalName ?? "Unassigned"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {invoice.documentState === "DRAFT" ? (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href={`/w/${params.workspaceId}/invoices/${params.invoiceId}/edit`}>
                  Edit Draft
                </Link>
              </Button>
              <Button size="sm" onClick={() => void handleIssue()}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Issue Invoice
              </Button>
            </>
          ) : null}
          {invoice.documentState === "ISSUED" ? (
            <>
              <Button size="sm" variant="outline" onClick={() => void handleCreateShareLink()}>
                <Link2 className="h-4 w-4" aria-hidden="true" />
                Share Link
              </Button>
              <Button size="sm" variant="outline" onClick={() => void handleSendEmail()}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Send Email
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href={`/api/v1/workspaces/${params.workspaceId}/invoices/${params.invoiceId}/pdf`} target="_blank" rel="noreferrer">
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print / PDF
                </a>
              </Button>
              {Number(invoice.amountDue) > 0 ? (
                <Button size="sm" onClick={() => setShowPay(!showPay)}>
                  <DollarSign className="h-4 w-4" aria-hidden="true" />
                  Record Payment
                </Button>
              ) : null}
              {Number(invoice.amountPaid) === 0 ? (
                <Button size="sm" variant="destructive" onClick={() => void handleVoid()}>
                  <Ban className="h-4 w-4" aria-hidden="true" />
                  Void
                </Button>
              ) : null}
            </>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => void handleDuplicate()}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Duplicate
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {statusMsg ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {statusMsg}
        </div>
      ) : null}

      {shareUrl ? (
        <div className="rounded-md border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-950">
          <p className="font-medium">Secure Client Portal Link (shown once — token stored hashed):</p>
          <Link href={shareUrl} target="_blank" className="mt-1 inline-block font-mono underline break-all">
            {shareUrl}
          </Link>
        </div>
      ) : null}

      {showPay ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record Manual Payment</CardTitle>
            <CardDescription>Recorded manually by workspace finance/owner; does not charge a card.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRecordPayment} className="grid gap-3 sm:grid-cols-4">
              <input
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="Amount"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card (External)</option>
                <option value="OTHER">Other</option>
              </select>
              <input
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Reference (optional)"
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <Button type="submit">Confirm Payment</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">Line Items & Totals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Description</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Unit Price</th>
                  <th className="py-2 text-right">Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 text-slate-900">{item.description}</td>
                    <td className="py-2.5 text-right font-mono">{Number(item.quantity)} {item.unit}</td>
                    <td className="py-2.5 text-right font-mono">{invoice.currency} {Number(item.unitPrice).toFixed(2)}</td>
                    <td className="py-2.5 text-right font-mono font-medium">{invoice.currency} {Number(item.grossAmount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto max-w-xs space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{invoice.currency} {Number(invoice.subtotalAmount).toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span className="font-mono">{invoice.currency} {Number(invoice.taxAmount).toFixed(2)}</span></div>
              <div className="flex justify-between font-semibold text-sm"><span>Total</span><span className="font-mono">{invoice.currency} {Number(invoice.totalAmount).toFixed(2)}</span></div>
              <div className="flex justify-between text-emerald-700"><span>Paid</span><span className="font-mono">-{invoice.currency} {Number(invoice.amountPaid).toFixed(2)}</span></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold text-indigo-800"><span>Balance Due</span><span className="font-mono">{invoice.currency} {Number(invoice.amountDue).toFixed(2)}</span></div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader><CardTitle className="text-base">Lifecycle Timeline</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs">
              {invoice.events.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-mono font-medium text-slate-800">{ev.eventType}</span>
                  <span className="text-slate-400">{ev.occurredAt.slice(0, 16).replace("T", " ")}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
