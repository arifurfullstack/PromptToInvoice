import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "@prompttoinvoice/db";
import { DomainError, sha256Hex } from "@prompttoinvoice/domain";
import { handleApiError } from "@/lib/server/http";
import { requireWorkspaceAccess } from "@/lib/server/tenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sanitizePdfText(value: string): string {
  // Standard PDF WinAnsi fonts reject control characters / unsupported glyphs
  return value.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?").slice(0, 240);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string; invoiceId: string }> }
) {
  const requestId = crypto.randomUUID();
  try {
    const { workspaceId, invoiceId } = await context.params;
    await requireWorkspaceAccess(workspaceId);

    const url = new URL(request.url);
    const paper = url.searchParams.get("paper") === "A4" ? "A4" : "LETTER";
    const [pageWidth, pageHeight] = paper === "A4" ? [595.28, 841.89] : [612, 792];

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
      contactEmail: invoice.profile.contactEmail,
      taxId: invoice.profile.taxId
    };
    const buyer = (invoice.clientSnapshot as Record<string, string | null> | null) ?? {
      legalName: invoice.client?.legalName ?? "Unassigned Client",
      email: invoice.client?.email ?? ""
    };

    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const margin = 48;
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    const drawText = (text: string, x: number, yPos: number, size = 10, bold = false, color = rgb(0.06, 0.09, 0.16)) => {
      page.drawText(sanitizePdfText(text), {
        x,
        y: yPos,
        size,
        font: bold ? fontBold : fontRegular,
        color
      });
    };

    // Header
    drawText(issuer.legalName || "PromptToInvoice", margin, y, 18, true);
    drawText(invoice.documentState, pageWidth - margin - 90, y + 2, 10, true, rgb(0.22, 0.19, 0.64));
    y -= 18;
    if (issuer.contactEmail) drawText(issuer.contactEmail, margin, y, 9, false, rgb(0.35, 0.4, 0.48));
    drawText(invoice.number || invoice.draftReference || "DRAFT", pageWidth - margin - 90, y, 13, true);
    y -= 14;
    if (issuer.taxId) drawText(`Tax ID: ${issuer.taxId}`, margin, y, 9, false, rgb(0.35, 0.4, 0.48));
    const datesText = `Issued: ${invoice.issueDate ? invoice.issueDate.toISOString().slice(0, 10) : "Draft"} | Due: ${invoice.dueDate ? invoice.dueDate.toISOString().slice(0, 10) : "-"}`;
    drawText(datesText, pageWidth - margin - 180, y, 8.5, false, rgb(0.35, 0.4, 0.48));

    y -= 18;
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 1.2,
      color: rgb(0.1, 0.12, 0.18)
    });

    // Bill To
    y -= 24;
    drawText("BILL TO", margin, y, 8.5, true, rgb(0.4, 0.45, 0.55));
    y -= 14;
    drawText(buyer.legalName || "Client", margin, y, 12, true);
    y -= 14;
    if (buyer.email) drawText(buyer.email, margin, y, 9.5, false, rgb(0.35, 0.4, 0.48));

    // Table Header
    const drawTableHeader = () => {
      y -= 26;
      page.drawRectangle({
        x: margin,
        y: y - 5,
        width: pageWidth - margin * 2,
        height: 20,
        color: rgb(0.95, 0.96, 0.98)
      });
      drawText("Description", margin + 6, y, 9, true);
      drawText("Qty", pageWidth - margin - 200, y, 9, true);
      drawText("Unit Price", pageWidth - margin - 140, y, 9, true);
      drawText("Gross", pageWidth - margin - 65, y, 9, true);
      y -= 18;
    };

    drawTableHeader();

    for (const item of invoice.items) {
      if (y < 120) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
        drawTableHeader();
      }
      drawText(item.description.slice(0, 56), margin + 6, y, 9.5);
      drawText(`${Number(item.quantity)} ${item.unit}`, pageWidth - margin - 200, y, 9);
      drawText(`${invoice.currency} ${Number(item.unitPrice).toFixed(2)}`, pageWidth - margin - 140, y, 9);
      drawText(`${invoice.currency} ${Number(item.grossAmount).toFixed(2)}`, pageWidth - margin - 65, y, 9, true);
      y -= 18;
    }

    // Totals block
    y -= 12;
    page.drawLine({
      start: { x: pageWidth - margin - 210, y },
      end: { x: pageWidth - margin, y },
      thickness: 0.8,
      color: rgb(0.8, 0.83, 0.88)
    });
    y -= 16;
    drawText("Subtotal (Net):", pageWidth - margin - 200, y, 9.5);
    drawText(`${invoice.currency} ${Number(invoice.subtotalAmount).toFixed(2)}`, pageWidth - margin - 80, y, 9.5);
    y -= 15;
    drawText(`Tax (${invoice.taxMode}):`, pageWidth - margin - 200, y, 9.5);
    drawText(`${invoice.currency} ${Number(invoice.taxAmount).toFixed(2)}`, pageWidth - margin - 80, y, 9.5);
    y -= 18;
    drawText("Total:", pageWidth - margin - 200, y, 11, true);
    drawText(`${invoice.currency} ${Number(invoice.totalAmount).toFixed(2)}`, pageWidth - margin - 80, y, 11, true);
    y -= 16;
    drawText("Balance Due:", pageWidth - margin - 200, y, 10, true, rgb(0.22, 0.19, 0.64));
    drawText(`${invoice.currency} ${Number(invoice.amountDue).toFixed(2)}`, pageWidth - margin - 80, y, 10, true, rgb(0.22, 0.19, 0.64));

    if (invoice.paymentInstructions && y > 80) {
      y -= 30;
      drawText("Payment Instructions:", margin, y, 9, true);
      y -= 13;
      drawText(invoice.paymentInstructions.slice(0, 110), margin, y, 8.5, false, rgb(0.3, 0.35, 0.42));
    }

    const pdfBytes = await pdfDoc.save();
    const sha = sha256Hex(Buffer.from(pdfBytes).toString("base64"));

    // Record deterministic document metadata for issued invoices (idempotent by objectKey)
    if (invoice.documentState === "ISSUED") {
      const objectKey = `invoices/${workspaceId}/${invoice.id}/v${invoice.version}-${paper}.pdf`;
      await prisma.documentFile.upsert({
        where: { objectKey },
        update: { sha256: sha, sizeBytes: pdfBytes.length, status: "READY" },
        create: {
          workspaceId,
          invoiceId: invoice.id,
          objectKey,
          sha256: sha,
          mimeType: "application/pdf",
          sizeBytes: pdfBytes.length,
          templateVersion: 1,
          status: "READY"
        }
      });
    }

    const filename = `${invoice.number || "draft-invoice"}.pdf`.replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Content-SHA256": sha,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
