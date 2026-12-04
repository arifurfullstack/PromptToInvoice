import Link from "next/link";
import { prisma } from "@prompttoinvoice/db";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { getWorkspaceEntitlements, requireWorkspaceAccess } from "@/lib/server/tenant";
import { Building2, ShieldCheck, Users, Activity } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WorkspaceDashboardPage({
  params
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  const ctx = await requireWorkspaceAccess(workspaceId);

  const [entitlements, profiles, recentAudits] = await Promise.all([
    getWorkspaceEntitlements(workspaceId),
    prisma.businessProfile.findMany({
      where: { workspaceId, status: "ACTIVE" },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
    }),
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 8
    })
  ]);

  const primaryProfile = profiles[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {ctx.workspace.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Multi-tenant workspace overview backed by live PostgreSQL records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="accent">{entitlements.planName} Plan</Badge>
          <Badge variant="success">{entitlements.subscriptionStatus}</Badge>
        </div>
      </div>

      {/* Real entitlement & workspace summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Business Profiles
            </CardDescription>
            <CardTitle className="text-2xl">
              {entitlements.profiles.used} / {entitlements.profiles.isUnlimited ? "∞" : entitlements.profiles.limit}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {primaryProfile ? primaryProfile.legalName : "No profile configured yet"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Team Seats
            </CardDescription>
            <CardTitle className="text-2xl">
              {entitlements.seats.used} / {entitlements.seats.isUnlimited ? "∞" : entitlements.seats.limit}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Includes active members & pending invites
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Monthly Issued Invoice Quota</CardDescription>
            <CardTitle className="text-2xl">
              {entitlements.invoicesPerMonth.isUnlimited
                ? "Unlimited"
                : `${entitlements.invoicesPerMonth.limit ?? 0} / mo`}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Default currency: {ctx.workspace.defaultCurrency}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Account Security
            </CardDescription>
            <CardTitle className="text-2xl">
              {ctx.user.mfaEnabled ? "2FA Active" : "2FA Off"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href={`/w/${workspaceId}/settings/security`}
              className="text-xs font-medium text-indigo-700 hover:underline"
            >
              Manage 2FA & sessions →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding / Profile status & Real Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Primary Business Profile</CardTitle>
            <CardDescription>Issuer legal details used on future invoices.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {primaryProfile ? (
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Legal Name</dt>
                  <dd className="font-medium text-slate-900">{primaryProfile.legalName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Country</dt>
                  <dd className="font-medium text-slate-900">{primaryProfile.countryCode}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Billing Email</dt>
                  <dd className="font-medium text-slate-900">{primaryProfile.contactEmail}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Tax Mode</dt>
                  <dd className="font-medium text-slate-900">{primaryProfile.defaultTaxMode}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Default Terms</dt>
                  <dd className="font-medium text-slate-900">Net {primaryProfile.defaultPaymentTerms}</dd>
                </div>
              </dl>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600">
                  Complete onboarding to create your primary legal business profile and invoice sequence.
                </p>
                <Button asChild size="sm">
                  <Link href="/onboarding">Complete onboarding</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                  Recent Workspace Audit Activity
                </CardTitle>
                <CardDescription>Append-only redacted security & workspace events.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {recentAudits.length === 0 ? (
              <p className="text-xs text-slate-500">No workspace audit events recorded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {recentAudits.map((log) => (
                  <li key={log.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="font-mono font-medium text-slate-900">{log.action}</span>
                      <span className="ml-2 text-slate-500">({log.objectType})</span>
                    </div>
                    <time className="text-slate-400">
                      {log.createdAt.toISOString().replace("T", " ").slice(0, 19)} UTC
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
