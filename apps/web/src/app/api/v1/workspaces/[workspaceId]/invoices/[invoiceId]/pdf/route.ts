import { NextResponse } from "next/server";
import { prisma } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import { requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);

    const invoice = await prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: {
        profile: true,
        client: true,
        items: { orderBy: { sortOrder: "asc" } }
      }
    });
    if (!invoice) throw new DomainError("NOT_FOUND", "Invoice not found.", 404);

    const issuer = (invoice.issuerSnapshot as Record<string, string | null> | null) ?? {
      legalName: invoice.profile.legalName,
      contactEmail: invoice.profile.contactEmail
    };
    const buyer = (invoice.clientSnapshot as Record<string, string | null> | null) ?? {
      legalName: invoice.client?.legalName ?? "Unassigned Client",
      email: invoice.client?.email ?? ""
    };

    const rows = invoice.items
      .map(
        (i) =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0">${escapeHtml(i.description)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace">${Number(i.quantity)} ${escapeHtml(i.unit)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace">${invoice.currency} ${Number(i.unitPrice).toFixed(2)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace">${invoice.currency} ${Number(i.grossAmount).toFixed(2)}</td>
          </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.number ?? "DRAFT")}</title>
  <style>
    @page { size: auto; margin: 16mm; }
    body { font-family: Inter, system-ui, sans-serif; color: #0f172a; margin: 0; padding: 32px; max-width: 820px; margin: 0 auto; }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:16px">
    <div>
      <h1 style="margin:0;font-size:24px">${escapeHtml(issuer.legalName ?? "")}</h1>
      <p style="margin:4px 0 0;font-size:13px;color:#475569">${escapeHtml(issuer.contactEmail ?? "")}</p>
    </div>
    <div style="text-align:right">
      <div style="font-size:12px;font-weight:600;color:#3730a3;text-transform:uppercase">${escapeHtml(invoice.documentState)}</div>
      <div style="font-size:20px;font-weight:700;font-family:monospace">${escapeHtml(invoice.number ?? "DRAFT")}</div>
      <div style="font-size:12px;color:#475569">Issued: ${invoice.issueDate ? invoice.issueDate.toISOString().slice(0, 10) : "Pending"} · Due: ${invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : "—"}</div>
    </div>
  </div>
  <div style="margin-top:24px">
    <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:600">Bill To</div>
    <div style="font-size:15px;font-weight:600;margin-top:4px">${escapeHtml(buyer.legalName ?? "")}</div>
    <div style="font-size:13px;color:#475569">${escapeHtml(buyer.email ?? "")}</div>
  </div>
  <table style="width:100%;border-collapse:collapse;margin-top:24px;font-size:13px">
    <thead>
      <tr style="background:#f8fafc;border-bottom:1px solid #cbd5e1">
        <th style="text-align:left;padding:8px">Description</th>
        <th style="text-align:right;padding:8px">Qty</th>
        <th style="text-align:right;padding:8px">Unit Price</th>
        <th style="text-align:right;padding:8px">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div style="margin-top:24px;margin-left:auto;max-width:280px;font-size:13px">
    <div style="display:flex;justify-content:space-between;padding:4px 0"><span>Subtotal</span><span style="font-family:monospace">${invoice.currency} ${Number(invoice.subtotalAmount).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;padding:4px 0"><span>Tax (${escapeHtml(invoice.taxMode)})</span><span style="font-family:monospace">${invoice.currency} ${Number(invoice.taxAmount).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-weight:700;font-size:15px"><span>Total</span><span style="font-family:monospace">${invoice.currency} ${Number(invoice.totalAmount).toFixed(2)}</span></div>
    <div style="display:flex;justify-content:space-between;padding:4px 0;color:#3730a3;font-weight:600"><span>Balance Due</span><span style="font-family:monospace">${invoice.currency} ${Number(invoice.amountDue).toFixed(2)}</span></div>
  </div>
  ${invoice.paymentInstructions ? `<div style="margin-top:32px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12px"><strong>Payment Instructions:</strong> ${escapeHtml(invoice.paymentInstructions)}</div>` : ""}
  ${invoice.publicNotes ? `<div style="margin-top:16px;font-size:12px;color:#475569">${escapeHtml(invoice.publicNotes)}</div>` : ""}
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
