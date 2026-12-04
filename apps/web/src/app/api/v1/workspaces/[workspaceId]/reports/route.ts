import { NextResponse } from "next/server";
import Decimal from "decimal.js";
import { prisma } from "@prompttoinvoice/db";
import { handleApiError } from "@/lib/server/http";
import { requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvSafeCell(value: string): string {
  // Neutralize spreadsheet formula injection (=, +, -, @)
  const neutralized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId } = await context.params;
    const url = new URL(request.url);
    const format = url.searchParams.get("format");
    await requireWorkspaceAccess(workspaceId, format === "csv" ? "reports.export" : "reports.read");

    const currency = url.searchParams.get("currency") === "EUR" ? "EUR" : "USD";
    const invoices = await prisma.invoice.findMany({
      where: {
        workspaceId,
        currency,
        documentState: "ISSUED",
        isSample: false
      },
      include: { client: { select: { displayName: true } } },
      orderBy: { issueDate: "desc" }
    });

    if (format === "csv") {
      const header = ["Invoice Number", "Client", "Issue Date", "Due Date", "Currency", "Subtotal", "Tax", "Total", "Paid", "Open Balance", "Settlement"];
      const rows = invoices.map((inv) => [
        inv.number ?? "",
        inv.client?.displayName ?? "",
        inv.issueDate ? inv.issueDate.toISOString().slice(0, 10) : "",
        inv.dueDate ? inv.dueDate.toISOString().slice(0, 10) : "",
        inv.currency,
        Number(inv.subtotalAmount).toFixed(2),
        Number(inv.taxAmount).toFixed(2),
        Number(inv.totalAmount).toFixed(2),
        Number(inv.amountPaid).toFixed(2),
        Number(inv.amountDue).toFixed(2),
        inv.settlementState
      ]);
      const csv = [header, ...rows].map((r) => r.map(csvSafeCell).join(",")).join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="invoices-${currency}-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store"
        }
      });
    }

    const todayMs = Date.now();
    let totalIssued = new Decimal(0);
    let totalCollected = new Decimal(0);
    let totalOpen = new Decimal(0);
    let totalOverdue = new Decimal(0);
    const aging = {
      current: new Decimal(0),
      days1to30: new Decimal(0),
      days31to60: new Decimal(0),
      days61to90: new Decimal(0),
      days90plus: new Decimal(0)
    };

    for (const inv of invoices) {
      const tot = new Decimal(inv.totalAmount.toString());
      const paid = new Decimal(inv.amountPaid.toString());
      const due = new Decimal(inv.amountDue.toString());
      totalIssued = totalIssued.plus(tot);
      totalCollected = totalCollected.plus(paid);
      totalOpen = totalOpen.plus(due);

      if (due.gt(0) && inv.dueDate) {
        const diffDays = Math.floor((todayMs - inv.dueDate.getTime()) / 86400000);
        if (diffDays <= 0) aging.current = aging.current.plus(due);
        else {
          totalOverdue = totalOverdue.plus(due);
          if (diffDays <= 30) aging.days1to30 = aging.days1to30.plus(due);
          else if (diffDays <= 60) aging.days31to60 = aging.days31to60.plus(due);
          else if (diffDays <= 90) aging.days61to90 = aging.days61to90.plus(due);
          else aging.days90plus = aging.days90plus.plus(due);
        }
      }
    }

    return NextResponse.json(
      {
        currency,
        generatedAt: new Date().toISOString(),
        basis: "Issued non-void invoices, currency-separated, excluding drafts and sample data",
        summary: {
          invoiceCount: invoices.length,
          issuedTotal: totalIssued.toFixed(2),
          collectedNet: totalCollected.toFixed(2),
          outstandingOpen: totalOpen.toFixed(2),
          overdueAmount: totalOverdue.toFixed(2)
        },
        aging: {
          current: aging.current.toFixed(2),
          days1to30: aging.days1to30.toFixed(2),
          days31to60: aging.days31to60.toFixed(2),
          days61to90: aging.days61to90.toFixed(2),
          days90plus: aging.days90plus.toFixed(2)
        },
        requestId
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
