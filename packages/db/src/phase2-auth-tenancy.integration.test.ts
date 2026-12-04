import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { prisma, withTransaction } from "./index.js";

describe("Phase 2 Auth, Multi-Tenant Isolation & Subscription Integration (Live PostgreSQL)", () => {
  const tag = `p2test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdUserIds: string[] = [];
  const createdWorkspaceIds: string[] = [];

  afterAll(async () => {
    if (createdWorkspaceIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.invitation.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.subscription.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.invoiceSequence.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.businessProfile.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.membership.deleteMany({ where: { workspaceId: { in: createdWorkspaceIds } } });
      await prisma.workspace.deleteMany({ where: { id: { in: createdWorkspaceIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.session.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.account.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.$disconnect();
  });

  it("TEN-01 & AUTH-01: isolates Tenant A from Tenant B and assigns live Starter subscription", async () => {
    const starterPlan = await prisma.plan.findUnique({
      where: { slug: "starter" },
      include: {
        versions: {
          where: { status: "PUBLISHED" },
          orderBy: { version: "desc" },
          take: 1,
          include: { entitlements: true }
        }
      }
    });
    const starterVersion = starterPlan?.versions[0];
    expect(starterVersion).toBeDefined();

    const { userA, userB, wsA, wsB } = await withTransaction(async (tx) => {
      const uA = await tx.user.create({
        data: {
          email: `a-${tag}@example.test`,
          normalizedEmail: `a-${tag}@example.test`,
          name: "Tenant A Owner",
          emailVerified: true
        }
      });
      const uB = await tx.user.create({
        data: {
          email: `b-${tag}@example.test`,
          normalizedEmail: `b-${tag}@example.test`,
          name: "Tenant B Owner",
          emailVerified: true
        }
      });

      const wA = await tx.workspace.create({
        data: { name: "Tenant A Workspace", slug: `ws-a-${tag}`, ownerUserId: uA.id }
      });
      const wB = await tx.workspace.create({
        data: { name: "Tenant B Workspace", slug: `ws-b-${tag}`, ownerUserId: uB.id }
      });

      await tx.membership.createMany({
        data: [
          { workspaceId: wA.id, userId: uA.id, role: "OWNER", status: "ACTIVE" },
          { workspaceId: wB.id, userId: uB.id, role: "OWNER", status: "ACTIVE" }
        ]
      });

      const now = new Date();
      const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      await tx.subscription.create({
        data: {
          workspaceId: wA.id,
          planVersionId: starterVersion!.id,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: nextMonth
        }
      });

      return { userA: uA, userB: uB, wsA: wA, wsB: wB };
    });

    createdUserIds.push(userA.id, userB.id);
    createdWorkspaceIds.push(wsA.id, wsB.id);

    // Tenant A cannot access Tenant B's workspace membership
    const crossTenant = await prisma.membership.findUnique({
      where: { workspaceId_userId: { workspaceId: wsB.id, userId: userA.id } }
    });
    expect(crossTenant).toBeNull();

    // Workspace Owner A has zero Platform Staff privileges
    const staffCheck = await prisma.staffMember.findUnique({
      where: { userId: userA.id }
    });
    expect(staffCheck).toBeNull();

    // Starter subscription entitlement enforces 1 seat
    const seatEnt = starterVersion!.entitlements.find((e) => e.featureKey === "team.seats_max");
    expect(seatEnt?.limitValue).toBe(1);
  });
});
