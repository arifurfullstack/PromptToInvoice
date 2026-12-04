import { prisma } from "@prompttoinvoice/db";
import { sha256Hex } from "@prompttoinvoice/domain";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export const dynamic = "force-dynamic";

export default async function PublicInvoicePortalPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const share = await prisma.shareToken.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: {
      invoice: {
        include: {
          items: { orderBy: { sortOrder: "asc" } }
        }
      }
    }
  });

  if (!share || share.revokedAt || (share.expiresAt && share.expiresAt < new Date())) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8">
          <h1 className="text-lg font-semibold text-slate-900">Invoice Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            This share link is invalid, expired, or has been revoked by the sender.
          </p>
        </div>
      </main>
    );
  }

  // Record access timestamp (non-blocking metadata; not proof of human legal service)
  await prisma.shareToken.update({
    where: { id: share.id },
    data: { lastAccessedAt: new Date() }
  });

  const inv = share.invoice;
  const issuer = (inv.issuerSnapshot as Record<string, string | null> | null) ?? {};
  const client = (inv.clientSnapshot as Record<string, string | null> | null) ?? {};

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <Card>
        <CardHeader className="border-b border-slate-200">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-xl">{issuer.legalName || "Invoice"}</CardTitle>
              <p className="mt-1 text-xs text-slate-500">{issuer.contactEmail || ""}</p>
            </div>
            <div className="text-right">
              <Badge variant={inv.documentState === "VOID" ? "danger" : "accent"}>
                {inv.documentState}
              </Badge>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900">{inv.number}</p>
              <p className="text-xs text-slate-500">
                Due: {inv.dueDate ? inv.dueDate.toISOString().slice(0, 10) : "—"}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="text-xs">
            <p className="font-semibold uppercase text-slate-500">Billed To</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{client.legalName || ""}</p>
            <p className="text-slate-600">{client.email || ""}</p>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Description</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inv.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 text-slate-900">{item.description}</td>
                  <td className="py-2.5 text-right font-mono">{Number(item.quantity)}</td>
                  <td className="py-2.5 text-right font-mono">{inv.currency} {Number(item.unitPrice).toFixed(2)}</td>
                  <td className="py-2.5 text-right font-mono font-medium">{inv.currency} {Number(item.grossAmount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ml-auto max-w-xs space-y-1.5 border-t border-slate-200 pt-3 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{inv.currency} {Number(inv.subtotalAmount).toFixed(2)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span className="font-mono">{inv.currency} {Number(inv.taxAmount).toFixed(2)}</span></div>
            <div className="flex justify-between font-semibold text-sm"><span>Total</span><span className="font-mono">{inv.currency} {Number(inv.totalAmount).toFixed(2)}</span></div>
            <div className="flex justify-between font-semibold text-indigo-800"><span>Balance Due</span><span className="font-mono">{inv.currency} {Number(inv.amountDue).toFixed(2)}</span></div>
          </div>

          {inv.paymentInstructions ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Payment Instructions</p>
              <p className="mt-1">{inv.paymentInstructions}</p>
            </div>
          ) : null}

          {inv.publicNotes ? (
            <p className="text-xs text-slate-600">{inv.publicNotes}</p>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
