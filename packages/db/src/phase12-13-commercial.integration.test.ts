import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma, withTransaction } from "./index.js";

describe("Phases 12 & 13: Support Tickets, Sales Leads, Reminders, Quotes, Recurring & API Keys (Live PostgreSQL)", () => {
  const tag = `p1213-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let userId: string | null = null;
  let workspaceId: string | null = null;
  let leadId: string | null = null;

  afterAll(async () => {
    if (leadId) {
      await prisma.salesLead.deleteMany({ where: { id: leadId } });
    }
    if (workspaceId) {
      await prisma.apiKey.deleteMany({ where: { workspaceId } });
      await prisma.recurringSchedule.deleteMany({ where: { workspaceId } });
      await prisma.quote.deleteMany({ where: { workspaceId } });
      await prisma.reminderRule.deleteMany({ where: { workspaceId } });
      await prisma.supportTicket.deleteMany({ where: { workspaceId } });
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

  it("persists SupportTicket, SalesLead, ReminderRule, Quote, RecurringSchedule, and hashed ApiKey", async () => {
    const res = await withTransaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: `${tag}@example.test`, normalizedEmail: `${tag}@example.test`, name: "P1213 Owner", emailVerified: true }
      });
      const ws = await tx.workspace.create({
        data: { name: "P1213 Agency", slug: tag, ownerUserId: user.id, defaultCurrency: "EUR" }
      });
      await tx.membership.create({ data: { workspaceId: ws.id, userId: user.id, role: "OWNER", status: "ACTIVE" } });
      const profile = await tx.businessProfile.create({
        data: { workspaceId: ws.id, legalName: "P1213 GmbH", displayName: "P1213", countryCode: "DE", contactEmail: `b-${tag}@example.test`, isDefault: true }
      });
      const client = await tx.clientRecord.create({
        data: { workspaceId: ws.id, legalName: "Euro Client", displayName: "Euro Client", normalizedName: "euro client", email: `c-${tag}@example.test`, normalizedEmail: `c-${tag}@example.test`, defaultCurrency: "EUR" }
      });

      const ticket = await tx.supportTicket.create({
        data: {
          workspaceId: ws.id,
          userId: user.id,
          subject: "VAT reverse charge question",
          category: "invoicing",
          messages: { create: { authorId: user.id, body: "How do we add legal wording?" } }
        }
      });

      const lead = await tx.salesLead.create({
        data: {
          companyName: "Enterprise Prospect Co",
          contactName: "Sam Lee",
          contactEmail: `lead-${tag}@example.test`,
          stage: "QUALIFIED",
          expectedValue: "12000.00",
          expectedCurrency: "USD"
        }
      });

      const rule = await tx.reminderRule.create({
        data: { workspaceId: ws.id, name: "7 days overdue", daysOffset: 7, isEnabled: true }
      });

      const quote = await tx.quote.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          clientId: client.id,
          quoteNumber: "QT-0001",
          title: "Q1 Architecture Retainer",
          currency: "EUR",
          linesJson: [{ sortOrder: 1, description: "Retainer", quantity: "1", unitPrice: "2500.00", taxRate: "0" }],
          subtotalAmount: "2500.00",
          taxAmount: "0.00",
          totalAmount: "2500.00"
        }
      });

      const recurring = await tx.recurringSchedule.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          clientId: client.id,
          name: "Monthly Retainer",
          cadence: "MONTHLY",
          currency: "EUR",
          linesJson: [{ sortOrder: 1, description: "Retainer", quantity: "1", unitPrice: "2500.00", taxRate: "0" }],
          nextRunDate: new Date("2027-01-01T00:00:00.000Z")
        }
      });

      const apiKey = await tx.apiKey.create({
        data: {
          workspaceId: ws.id,
          name: "Read-only ERP sync",
          keyPrefix: "pti_test1234",
          keyHash: `hash-${tag}`,
          scopes: ["invoices:read", "reports:read"],
          createdById: user.id
        }
      });

      return { user, ws, lead, ticket, rule, quote, recurring, apiKey };
    });

    userId = res.user.id;
    workspaceId = res.ws.id;
    leadId = res.lead.id;

    expect(res.ticket.status).toBe("OPEN");
    expect(res.lead.stage).toBe("QUALIFIED");
    expect(res.rule.daysOffset).toBe(7);
    expect(res.quote.totalAmount.toString()).toBe("2500");
    expect(res.recurring.cadence).toBe("MONTHLY");
    expect(res.apiKey.scopes).toContain("invoices:read");
  });
});
