export type PaperSize = "LETTER" | "A4";

export interface PdfRenderRequest {
  invoiceId: string;
  templateVersion: number;
  paperSize: PaperSize;
  snapshot: Record<string, unknown>;
}

export interface PdfRenderResult {
  buffer: Uint8Array;
  sha256: string;
  sizeBytes: number;
}

export interface PdfRenderer {
  renderInvoice(request: PdfRenderRequest): Promise<PdfRenderResult>;
}
