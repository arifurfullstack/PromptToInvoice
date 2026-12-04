import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma, withTransaction } from "./index.js";

describe("Phase 4 Reusable Data (Profiles, Clients, Catalog, Tax Codes) — Live PostgreSQL", () => {
  const tag = `p4test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let userId: string | null = null;
  let workspaceId: string | null = null;

  afterAll(async () => {
    if (workspaceId) {
      await prisma.catalogItem.deleteMany({ where: { workspaceId } });
      await prisma.taxCode.deleteMany({ where: { workspaceId } });
      await prisma.clientRecord.deleteMany({ where: { workspaceId } });
      await prisma.invoiceSequence.deleteMany({ where: { workspaceId } });
      await prisma.businessProfile.deleteMany({ where: { workspaceId } });
      await prisma.membership.deleteMany({ where: { workspaceId } });
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("persists scoped BusinessProfile, ClientRecord, TaxCode, and CatalogItem with decimal precision and safe archiving", async () => {
    const created = await withTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: `${tag}@example.test`,
          normalizedEmail: `${tag}@example.test`,
          name: "Phase 4 Test Owner",
          emailVerified: true
        }
      });

      const ws = await tx.workspace.create({
        data: { name: "Phase 4 Agency", slug: tag, ownerUserId: user.id, defaultCurrency: "EUR" }
      });

      await tx.membership.create({
        data: { workspaceId: ws.id, userId: user.id, role: "OWNER", status: "ACTIVE" }
      });

      const profile = await tx.businessProfile.create({
        data: {
          workspaceId: ws.id,
          legalName: "Berlin Advisory GmbH",
          displayName: "Berlin Advisory",
          countryCode: "DE",
          contactEmail: `billing-${tag}@example.test`,
          defaultCurrency: "EUR",
          defaultTaxMode: "INCLUSIVE",
          isDefault: true
        }
      });

      const tax = await tx.taxCode.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          code: "DE-VAT-19",
          label: "German VAT 19%",
          mode: "INCLUSIVE",
          rateDecimal: "19.0000"
        }
      });

      const client = await tx.clientRecord.create({
        data: {
          workspaceId: ws.id,
          clientType: "COMPANY",
          legalName: "Munich Client AG",
          displayName: "Munich Client",
          normalizedName: "munich client",
          email: `ap-${tag}@munich.test`,
          normalizedEmail: `ap-${tag}@munich.test`,
          defaultCurrency: "EUR",
          paymentTerms: 15
        }
      });

      const catalog = await tx.catalogItem.create({
        data: {
          workspaceId: ws.id,
          profileId: profile.id,
          name: "Senior Engineering Day",
          normalizedName: "senior engineering day",
          unit: "day",
          defaultQuantity: "1.000000",
          unitPrice: "950.500000",
          currency: "EUR",
          taxCodeId: tax.id
        }
      });

      return { user, ws, profile, tax, client, catalog };
    });

    userId = created.user.id;
    workspaceId = created.ws.id;

    expect(created.catalog.unitPrice.toString()).toBe("950.5");
    expect(created.tax.rateDecimal.toString()).toBe("19");

    // Archive client safely without deleting record
    const archived = await prisma.clientRecord.update({
      where: { id: created.client.id },
      data: { status: "ARCHIVED", archivedAt: new Date() }
    });
    expect(archived.status).toBe("ARCHIVED");
  });
});
