import { prisma } from "@prompttoinvoice/db";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { requireStaffAccess } from "@/lib/server/tenant";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const ctx = await requireStaffAccess("admin.overview.read");

  const [totalUsers, verifiedUsers, activeWorkspaces, activeSubscriptions, recentAudits] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { emailVerified: true } }),
      prisma.workspace.count({ where: { status: "ACTIVE" } }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, action: true, objectType: true, actorType: true, createdAt: true }
      })
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Platform Operations Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <strong>{ctx.staff.roleName}</strong>. Customer invoice documents are never exposed by default.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Users</CardDescription>
            <CardTitle className="text-2xl">{totalUsers}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">{verifiedUsers} email verified</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Workspaces</CardDescription>
            <CardTitle className="text-2xl">{activeWorkspaces}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Isolated multi-tenant boundaries</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active SaaS Subscriptions</CardDescription>
            <CardTitle className="text-2xl">{activeSubscriptions}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Separate from tenant receivables</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>MFA Enforcement</CardDescription>
            <CardTitle className="text-2xl">{ctx.user.mfaEnabled ? "Active" : "Setup Needed"}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">Privileged staff security control</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Platform Audit Trail</CardTitle>
          <CardDescription>Redacted operational and security events across the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-slate-100 text-xs">
            {recentAudits.map((log) => (
              <li key={log.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2">
                  <Badge variant="neutral">{log.actorType}</Badge>
                  <span className="font-mono font-medium text-slate-900">{log.action}</span>
                  <span className="text-slate-500">on {log.objectType}</span>
                </div>
                <time className="text-slate-400">
                  {log.createdAt.toISOString().replace("T", " ").slice(0, 19)} UTC
                </time>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
