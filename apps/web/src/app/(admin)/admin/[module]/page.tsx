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
    title: "Super Admin — Staff Roles, Feature Flags & System Controls",
    description: "Manage platform staff accounts, MFA policy, and server-side release flags.",
    permission: "admin.staff.manage"
  },
  billing: {
    title: "Billing Admin — SaaS Plans & Subscriptions",
    description: "Published plan catalog, active workspace subscriptions, and SaaS billing reconciliation.",
    permission: "admin.billing.read"
  },
  sales: {
    title: "Sales Admin — Enterprise Pipeline & Inbound Leads",
    description: "Real inbound leads captured from /contact and enterprise outreach.",
    permission: "admin.sales.read"
  },
  support: {
    title: "Support — Scoped Customer Ticket Queue",
    description: "Customer support tickets with zero unrestricted tenant invoice access.",
    permission: "admin.support.read"
  },
  "customer-success": {
    title: "Customer Success — Real Activation Funnel & Retention",
    description: "Live PostgreSQL funnel: verified users → onboarded workspaces → issued invoices.",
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

  if (mod === "sales") {
    const leads = await prisma.salesLead.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{meta.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
        </div>
        <Card>
          <CardHeader><CardTitle className="text-base">Sales Pipeline ({leads.length})</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {leads.length === 0 ? (
              <p className="text-slate-500">No inbound leads recorded yet.</p>
            ) : (
              leads.map((l) => (
                <div key={l.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{l.companyName} — {l.contactName}</p>
                    <p className="text-slate-500">{l.contactEmail} · Source: {l.consentSource}</p>
                  </div>
                  <Badge variant="accent">{l.stage}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (mod === "support") {
    const tickets = await prisma.supportTicket.findMany({
      include: { workspace: { select: { name: true } } },
      orderBy: { updatedAt: "desc" },
      take: 50
    });
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{meta.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
        </div>
        <Card>
          <CardHeader><CardTitle className="text-base">Support Queue ({tickets.length})</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {tickets.length === 0 ? (
              <p className="text-slate-500">No open support tickets.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{t.subject}</p>
                    <p className="text-slate-500">{t.workspace.name} · {t.category}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant="neutral">{t.priority}</Badge>
                    <Badge variant="accent">{t.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (mod === "customer-success") {
    const [verifiedUsers, totalWorkspaces, onboardedWorkspaces, workspacesWithIssued] = await Promise.all([
      prisma.user.count({ where: { emailVerified: true } }),
      prisma.workspace.count({ where: { status: "ACTIVE" } }),
      prisma.workspace.count({ where: { status: "ACTIVE", onboardingCompleted: true } }),
      prisma.invoice.groupBy({ by: ["workspaceId"], where: { documentState: "ISSUED" } })
    ]);
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{meta.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardHeader className="pb-2"><CardDescription>Verified Users</CardDescription><CardTitle className="text-2xl">{verifiedUsers}</CardTitle></CardHeader></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Active Workspaces</CardDescription><CardTitle className="text-2xl">{totalWorkspaces}</CardTitle></CardHeader></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Onboarded Workspaces</CardDescription><CardTitle className="text-2xl">{onboardedWorkspaces}</CardTitle></CardHeader></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Activated (≥1 Issued)</CardDescription><CardTitle className="text-2xl">{workspacesWithIssued.length}</CardTitle></CardHeader></Card>
        </div>
      </div>
    );
  }

  const [flags, plans, staff, audits] = await Promise.all([
    prisma.featureFlag.findMany({ orderBy: { key: "asc" } }),
    prisma.plan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, status: true } }),
    prisma.staffMember.findMany({ include: { user: { select: { name: true, mfaEnabled: true } }, role: { select: { name: true } } } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 })
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{meta.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
      </div>

      {mod === "super" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Platform Staff ({staff.length})</CardTitle></CardHeader>
            <CardContent className="divide-y divide-slate-100 text-xs">
              {staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-900">{s.user.name}</span>
                  <Badge variant="accent">{s.role.name}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Release Feature Flags ({flags.length})</CardTitle></CardHeader>
            <CardContent className="divide-y divide-slate-100 text-xs">
              {flags.map((f) => (
                <div key={f.id} className="flex items-center justify-between py-2.5">
                  <span className="font-mono text-slate-900">{f.key}</span>
                  <Badge variant={f.isEnabled ? "success" : "neutral"}>{f.isEnabled ? "Enabled" : "Disabled"}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : mod === "billing" ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Published Plan Catalog ({plans.length})</CardTitle></CardHeader>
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
          <CardHeader><CardTitle className="text-base">Redacted Audit Trail ({audits.length})</CardTitle></CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {audits.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2">
                <div>
                  <Badge variant="neutral" className="mr-2">{a.actorType}</Badge>
                  <span className="font-mono text-slate-900">{a.action}</span>
                </div>
                <span className="text-slate-400">{a.createdAt.toISOString().slice(0, 19).replace("T", " ")}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
