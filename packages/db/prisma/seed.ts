import "dotenv/config";
import {
  PrismaClient,
  BillingInterval,
  PlanStatus,
  StaffRoleKey,
  UsageResetPolicy
} from "@prisma/client";

const prisma = new PrismaClient();

async function seedPlans() {
  const planDefs = [
    {
      slug: "starter",
      name: "Starter",
      description: "Essential AI-assisted and manual invoicing for solo freelancers.",
      sortOrder: 1,
      monthlyUsdCents: 0,
      entitlements: [
        { featureKey: "invoices.issued_per_month", limitValue: 5, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.CALENDAR_MONTH_UTC },
        { featureKey: "business_profiles.max", limitValue: 1, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "team.seats_max", limitValue: 1, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "ai.generations_per_month", limitValue: 10, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.CALENDAR_MONTH_UTC },
        { featureKey: "templates.branded", limitValue: null, isUnlimited: false, isEnabled: false, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "reports.advanced", limitValue: null, isUnlimited: false, isEnabled: false, resetPolicy: UsageResetPolicy.NONE }
      ]
    },
    {
      slug: "professional",
      name: "Professional",
      description: "Unlimited monthly invoicing, branded templates, and dashboard analytics.",
      sortOrder: 2,
      monthlyUsdCents: 1500,
      entitlements: [
        { featureKey: "invoices.issued_per_month", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "business_profiles.max", limitValue: 1, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "team.seats_max", limitValue: 1, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "ai.generations_per_month", limitValue: 100, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "templates.branded", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "reports.advanced", limitValue: null, isUnlimited: false, isEnabled: false, resetPolicy: UsageResetPolicy.NONE }
      ]
    },
    {
      slug: "business",
      name: "Business",
      description: "Multi-profile invoicing, team roles, advanced reporting, and priority support.",
      sortOrder: 3,
      monthlyUsdCents: 3900,
      entitlements: [
        { featureKey: "invoices.issued_per_month", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "business_profiles.max", limitValue: 5, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "team.seats_max", limitValue: 5, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "ai.generations_per_month", limitValue: 500, isUnlimited: false, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "templates.branded", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "reports.advanced", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE }
      ]
    },
    {
      slug: "enterprise",
      name: "Enterprise",
      description: "Custom contractual limits, dedicated support, and bespoke compliance workflows.",
      sortOrder: 4,
      monthlyUsdCents: null,
      entitlements: [
        { featureKey: "invoices.issued_per_month", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "business_profiles.max", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "team.seats_max", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "ai.generations_per_month", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.BILLING_PERIOD },
        { featureKey: "templates.branded", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE },
        { featureKey: "reports.advanced", limitValue: null, isUnlimited: true, isEnabled: true, resetPolicy: UsageResetPolicy.NONE }
      ]
    }
  ];

  for (const def of planDefs) {
    const plan = await prisma.plan.upsert({
      where: { slug: def.slug },
      update: {
        name: def.name,
        description: def.description,
        sortOrder: def.sortOrder,
        status: PlanStatus.PUBLISHED,
        isPublic: true
      },
      create: {
        slug: def.slug,
        name: def.name,
        description: def.description,
        sortOrder: def.sortOrder,
        status: PlanStatus.PUBLISHED,
        isPublic: true
      }
    });

    const planVersion = await prisma.planVersion.upsert({
      where: { planId_version: { planId: plan.id, version: 1 } },
      update: { status: PlanStatus.PUBLISHED },
      create: {
        planId: plan.id,
        version: 1,
        status: PlanStatus.PUBLISHED,
        effectiveFrom: new Date("2026-12-01T00:00:00.000Z"),
        metadata: { provisional: true, source: "PRD-v1.0" }
      }
    });

    const interval = def.slug === "enterprise" ? BillingInterval.CUSTOM : BillingInterval.MONTH;
    await prisma.planPrice.upsert({
      where: {
        planVersionId_currency_interval: {
          planVersionId: planVersion.id,
          currency: "USD",
          interval
        }
      },
      update: {
        unitAmountCents: def.monthlyUsdCents,
        isActive: true
      },
      create: {
        planVersionId: planVersion.id,
        currency: "USD",
        interval,
        unitAmountCents: def.monthlyUsdCents,
        isActive: true
      }
    });

    for (const ent of def.entitlements) {
      await prisma.planEntitlement.upsert({
        where: {
          planVersionId_featureKey: {
            planVersionId: planVersion.id,
            featureKey: ent.featureKey
          }
        },
        update: {
          limitValue: ent.limitValue,
          isUnlimited: ent.isUnlimited,
          isEnabled: ent.isEnabled,
          resetPolicy: ent.resetPolicy
        },
        create: {
          planVersionId: planVersion.id,
          ...ent
        }
      });
    }
  }
}

async function seedStaffRoles() {
  const roles = [
    { key: StaffRoleKey.SUPER_ADMIN, name: "Super Admin", description: "Full platform operations, staff RBAC, plan catalog, audited emergency actions." },
    { key: StaffRoleKey.BILLING_ADMIN, name: "Billing Admin", description: "SaaS subscriptions, platform fee refunds, billing reconciliation." },
    { key: StaffRoleKey.SUPPORT, name: "Support & Customer Success", description: "Account metadata, tickets, onboarding status, limited troubleshooting." },
    { key: StaffRoleKey.SALES_ADMIN, name: "Sales Admin", description: "Enterprise leads, sales pipeline, onboarding handoff." },
    { key: StaffRoleKey.SECURITY_OPS, name: "Security & Operations", description: "Audit logs, webhooks, job queues, incident monitoring." },
    { key: StaffRoleKey.AUDITOR, name: "Read-Only Auditor", description: "Read-only platform operational data and audit trails." }
  ];

  for (const role of roles) {
    await prisma.staffRole.upsert({
      where: { key: role.key },
      update: { name: role.name, description: role.description },
      create: role
    });
  }
}

async function seedSystemTemplates() {
  const existing = await prisma.template.findFirst({
    where: { slug: "clean-ledger", isSystem: true }
  });

  const template =
    existing ??
    (await prisma.template.create({
      data: {
        slug: "clean-ledger",
        name: "Clean Ledger",
        isSystem: true
      }
    }));

  await prisma.templateVersion.upsert({
    where: { templateId_version: { templateId: template.id, version: 1 } },
    update: { isPublished: true },
    create: {
      templateId: template.id,
      version: 1,
      isPublished: true,
      configJson: {
        paperSizes: ["LETTER", "A4"],
        accentColor: "#3730A3",
        fontFamily: "Inter",
        showLogo: true
      }
    }
  });
}

async function seedFeatureFlags() {
  const flags = [
    { key: "p1.team_roles", description: "Enable multi-user team roles and invitations (Phase 12)", isEnabled: false },
    { key: "p1.multi_profile", description: "Enable multiple business profiles on paid tiers (Phase 12)", isEnabled: false },
    { key: "p2.stripe_connect", description: "Enable online customer invoice payments via Stripe Connect (Phase 13)", isEnabled: false }
  ];

  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { description: flag.description },
      create: flag
    });
  }
}

async function main() {
  await seedPlans();
  await seedStaffRoles();
  await seedSystemTemplates();
  await seedFeatureFlags();
  console.log("Seed completed idempotently (plans, staff roles, system template, feature flags).");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
