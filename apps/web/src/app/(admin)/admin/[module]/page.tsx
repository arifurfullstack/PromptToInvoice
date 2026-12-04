import { notFound } from "next/navigation";
import { prisma } from "@prompttoinvoice/db";
import type { StaffPermission } from "@prompttoinvoice/domain";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { requireStaffAccess } from "@/lib/server/tenant";

export const dynamic = "force-dynamic";

const MODULE_META: Record<
  string,
  { title: string; description: string; permission: StaffPermission }
> = {
  super: {
    title: "Super Admin — Staff Roles & System Controls",
    description: "Manage platform staff accounts, MFA policy, and versioned plan catalog.",
    permission: "admin.staff.manage"
  },
  billing: {
    title: "Billing Admin — SaaS Plans & Subscriptions",
    description: "Published plan catalog, active workspace subscriptions, and SaaS billing reconciliation.",
    permission: "admin.billing.read"
  },
  sales: {
    title: "Sales Admin — Enterprise Pipeline & Onboarding",
    description: "Track enterprise inquiries, account activation, and onboarding handoff.",
    permission: "admin.sales.read"
  },
  support: {
    title: "Support — Account Metadata & Troubleshooting",
    description: "Scoped account verification status and workspace metadata without tenant invoice contents.",
    permission: "admin.support.read"
  },
  "customer-success": {
    title: "Customer Success — Activation & Retention",
    description: "Monitor workspace onboarding completion and entitlement utilization.",
    permission: "admin.customer_success.read"
  },
  audit: {
    title: "Security & Audit Trail",
    description: "Append-only redacted platform audit log.",
    permission: "admin.audit.read"
  }
};

export default async function AdminModulePage({
  params
}: {
  params: Promise<{ module: string }>;
}) {
  const { module: mod } = await params;
  const meta = MODULE_META[mod];
  if (!meta) notFound();

  await requireStaffAccess(meta.permission);

  const [workspaces, plans, staff] = await Promise.all([
    prisma.workspace.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        name: true,
        defaultCurrency: true,
        onboardingCompleted: true,
        createdAt: true
      }
    }),
    prisma.plan.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, slug: true, name: true, status: true }
    }),
    prisma.staffMember.findMany({
      include: {
        user: { select: { name: true, mfaEnabled: true } },
        role: { select: { key: true, name: true } }
      }
    })
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{meta.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
      </div>

      {mod === "super" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Platform Staff Directory ({staff.length})</CardTitle>
            <CardDescription>Separate from workspace roles; MFA required for privileged operations.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 text-sm">
            {staff.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-900">{s.user.name}</span>
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{s.role.name}</Badge>
                  <Badge variant={s.user.mfaEnabled ? "success" : "warning"}>
                    {s.user.mfaEnabled ? "MFA On" : "MFA Pending"}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : mod === "billing" ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Published Plan Catalog ({plans.length})</CardTitle>
            <CardDescription>Live PostgreSQL plan definitions.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 text-sm">
            {plans.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-slate-900">{p.name}</span>
                <Badge variant="success">{p.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Active Workspaces ({workspaces.length})</CardTitle>
            <CardDescription>Metadata only — tenant invoice documents remain strictly isolated.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 text-sm">
            {workspaces.map((ws) => (
              <div key={ws.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-slate-900">{ws.name}</p>
                  <p className="text-xs text-slate-500">Currency: {ws.defaultCurrency}</p>
                </div>
                <Badge variant={ws.onboardingCompleted ? "success" : "warning"}>
                  {ws.onboardingCompleted ? "Onboarded" : "In Onboarding"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
