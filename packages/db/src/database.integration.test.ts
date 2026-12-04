import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { checkDatabaseHealth, prisma, withTransaction } from "./index.js";

describe("Live PostgreSQL Integration & CRUD Verification", () => {
  const testRunSuffix = `p1test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let createdUserId: string | null = null;
  let createdWorkspaceId: string | null = null;

  afterAll(async () => {
    // Clean up ONLY the uniquely-tagged records created by this test run (never truncate)
    if (createdWorkspaceId) {
      await prisma.invoiceItem.deleteMany({ where: { workspaceId: createdWorkspaceId } });
      await prisma.invoice.deleteMany({ where: { workspaceId: createdWorkspaceId } });
      await prisma.clientRecord.deleteMany({ where: { workspaceId: createdWorkspaceId } });
      await prisma.businessProfile.deleteMany({ where: { workspaceId: createdWorkspaceId } });
      await prisma.membership.deleteMany({ where: { workspaceId: createdWorkspaceId } });
      await prisma.workspace.deleteMany({ where: { id: createdWorkspaceId } });
    }
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    await prisma.$disconnect();
  });

  it("verifies live PostgreSQL connectivity", async () => {
    const health = await checkDatabaseHealth();
    expect(health.ok).toBe(true);
    expect(health.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("reads seeded published plans and staff roles from live DB", async () => {
    const plans = await prisma.plan.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" }
    });
    expect(plans.map((p) => p.slug)).toEqual(["starter", "professional", "business", "enterprise"]);

    const staffRoles = await prisma.staffRole.findMany();
    expect(staffRoles.length).toBeGreaterThanOrEqual(6);
  });

  it("performs full transactional tenant CRUD and enforces unique issued invoice number constraint", async () => {
    const result = await withTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: `${testRunSuffix}@example.test`,
          normalizedEmail: `${testRunSuffix}@example.test`,
          name: "Phase 1 Integration Test User",
          emailVerified: true
        }
      });

      const workspace = await tx.workspace.create({
        data: {
          name: "Phase 1 Test Workspace",
          slug: testRunSuffix,
          ownerUserId: user.id,
          defaultCurrency: "USD"
        }
      });

      await tx.membership.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: "OWNER",
          status: "ACTIVE"
        }
      });

      const profile = await tx.businessProfile.create({
        data: {
          workspaceId: workspace.id,
          legalName: "Test Studio LLC",
          displayName: "Test Studio",
          countryCode: "US",
          contactEmail: `billing-${testRunSuffix}@example.test`,
          defaultCurrency: "USD",
          isDefault: true
        }
      });

      const client = await tx.clientRecord.create({
        data: {
          workspaceId: workspace.id,
          legalName: "Acme Corp",
          displayName: "Acme Corp",
          normalizedName: "acme corp",
          email: `ap-${testRunSuffix}@acme.test`,
          normalizedEmail: `ap-${testRunSuffix}@acme.test`,
          defaultCurrency: "USD"
        }
      });

      const invoice = await tx.invoice.create({
        data: {
          workspaceId: workspace.id,
          profileId: profile.id,
          clientId: client.id,
          series: "INV",
          number: "INV-0001",
          currency: "USD",
          taxMode: "EXCLUSIVE",
          documentState: "ISSUED",
          subtotalAmount: "1080.00",
          discountAmount: "120.00",
          taxAmount: "86.40",
          totalAmount: "1166.40",
          amountDue: "1166.40",
          issuedAt: new Date(),
          items: {
            create: [
              {
                workspaceId: workspace.id,
                sortOrder: 1,
                description: "Consulting",
                quantity: "10.000000",
                unit: "hour",
                unitPrice: "120.000000",
                lineDiscountAmount: "120.00",
                taxRateDecimal: "8.0000",
                netAmount: "1080.00",
                taxAmount: "86.40",
                grossAmount: "1166.40"
              }
            ]
          }
        },
        include: { items: true }
      });

      return { user, workspace, profile, client, invoice };
    });

    createdUserId = result.user.id;
    createdWorkspaceId = result.workspace.id;

    expect(result.invoice.totalAmount.toString()).toBe("1166.4");
    expect(result.invoice.items).toHaveLength(1);

    // Update check
    const updatedClient = await prisma.clientRecord.update({
      where: { id: result.client.id },
      data: { displayName: "Acme Corp Updated" }
    });
    expect(updatedClient.displayName).toBe("Acme Corp Updated");

    // Partial unique index check: duplicate (workspace_id, profile_id, series, number) must fail
    await expect(
      prisma.invoice.create({
        data: {
          workspaceId: result.workspace.id,
          profileId: result.profile.id,
          clientId: result.client.id,
          series: "INV",
          number: "INV-0001",
          currency: "USD",
          documentState: "ISSUED"
        }
      })
    ).rejects.toThrow();
  });
});
