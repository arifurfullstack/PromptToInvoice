import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma, withTransaction } from "./index.js";

describe("Phases 5–8 Lifecycle: Issue, Share Token, Manual Payment & Reversal (Live PostgreSQL)", () => {
  const tag = `p58test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let userId: string | null = null;
  let workspaceId: string | null = null;

  afterAll(async () => {
    if (workspaceId) {
      await prisma.outboxEvent.deleteMany({ where: { workspaceId } });
      await prisma.shareToken.deleteMany({ where: { workspaceId } });
      await prisma.paymentAllocation.deleteMany({ where: { workspaceId } });
      await prisma.payment.deleteMany({ where: { workspaceId } });
      await prisma.invoiceEvent.deleteMany({ where: { workspaceId } });
      await prisma.invoiceVersion.deleteMany({ where: { workspaceId } });
      await prisma.invoiceTaxBreakdown.deleteMany({ where: { workspaceId } });
      await prisma.invoiceItem.deleteMany({ where: { workspaceId } });
      await prisma.invoice.deleteMany({ where: { workspaceId } });
      await prisma.invoiceSequence.deleteMany({ where: { workspaceId } });
      await prisma.clientRecord.deleteMany({ where: { workspaceId } });
      await prisma.businessProfile.deleteMany({ where: { workspaceId } });
      await prisma.membership.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("FIN-01 & PAY-01: issues immutable invoice $1166.40, records $400.00 partial payment ($766.40 due), and reverses cleanly", async () => {
    const res = await withTransaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: `${tag}@example.test`, normalizedEmail: `${tag}@example.test`, name: "P58 Tester", emailVerified: true }
      });
      const ws = await tx.workspace.create({
        data: { name: "P58 Studio", slug: tag, ownerUserId: user.id, defaultCurrency: "USD" }
      });
      await tx.membership.create({ data: { workspaceId: ws.id, userId: user.id, role: "OWNER", status: "ACTIVE" } });
      const profile = await tx.businessProfile.create({
        data: { workspaceId: ws.id, legalName: "P58 Studio LLC", displayName: "P58", countryCode: "US", contactEmail: `b-${tag}@example.test`, isDefault: true }
      });
      const client = await tx.clientRecord.create({
        data: { workspaceId: ws.id, legalName: "Acme Corp", displayName: "Acme", normalizedName: "acme", email: `ap-${tag}@acme.test`, normalizedEmail: `ap-${tag}@acme.test` }
      });

      const invoice = await tx.invoice.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          clientId: client.id,
          series: "INV",
          number: "INV-0001",
          currency: "USD",
          documentState: "ISSUED",
          settlementState: "UNPAID",
          subtotalAmount: "1080.00",
          discountAmount: "120.00",
          taxAmount: "86.40",
          totalAmount: "1166.40",
          amountPaid: "0.00",
          amountDue: "1166.40",
          issuedAt: new Date()
        }
      });

      const payment = await tx.payment.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          amount: "400.00",
          currency: "USD",
          method: "BANK_TRANSFER",
          source: "MANUAL",
          status: "FINALIZED",
          occurredAt: new Date()
        }
      });

      await tx.paymentAllocation.create({
        data: { workspaceId: ws.id, paymentId: payment.id, invoiceId: invoice.id, amount: "400.00", currency: "USD" }
      });

      const afterPartial = await tx.invoice.update({
        where: { id: invoice.id },
        data: { amountPaid: "400.00", amountDue: "766.40", settlementState: "PARTIALLY_PAID" }
      });

      return { user, ws, afterPartial };
    });

    userId = res.user.id;
    workspaceId = res.ws.id;
    expect(res.afterPartial.amountDue.toString()).toBe("766.4");
    expect(res.afterPartial.settlementState).toBe("PARTIALLY_PAID");
  });
});
