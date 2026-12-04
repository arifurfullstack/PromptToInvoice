import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/server/session";
import { hasStaffPermission } from "@prompttoinvoice/domain";
import { Badge } from "@prompttoinvoice/ui";
import { ShieldAlert, LayoutDashboard, Users, CreditCard, Briefcase, LifeBuoy, TrendingUp, ScrollText } from "lucide-react";

export const metadata: Metadata = {
  title: "Platform Admin Console",
  robots: { index: false, follow: false }
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCurrentSession();
  if (!ctx) {
    redirect("/admin-login");
  }

  if (!ctx.staff) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 text-center">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
          <ShieldAlert className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-semibold text-slate-900">Platform Staff Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Workspace owner or admin roles do not grant access to the platform operations console.
          </p>
          <Link
            href="/select-workspace"
            className="mt-5 inline-flex items-center rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
          >
            Return to Workspaces
          </Link>
        </div>
      </main>
    );
  }

  const role = ctx.staff.roleKey;
  const nav = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, allowed: hasStaffPermission(role, "admin.overview.read") },
    { href: "/admin/super", label: "Super Admin", icon: Users, allowed: hasStaffPermission(role, "admin.staff.manage") },
    { href: "/admin/billing", label: "Billing", icon: CreditCard, allowed: hasStaffPermission(role, "admin.billing.read") },
    { href: "/admin/sales", label: "Sales", icon: Briefcase, allowed: hasStaffPermission(role, "admin.sales.read") },
    { href: "/admin/support", label: "Support", icon: LifeBuoy, allowed: hasStaffPermission(role, "admin.support.read") },
    { href: "/admin/customer-success", label: "Customer Success", icon: TrendingUp, allowed: hasStaffPermission(role, "admin.customer_success.read") },
    { href: "/admin/audit", label: "Audit Trail", icon: ScrollText, allowed: hasStaffPermission(role, "admin.audit.read") }
  ].filter((item) => item.allowed);

  return (
    <div className="flex min-h-screen bg-[#111315] text-white">
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-white/10 p-4 lg:flex">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-sm font-semibold tracking-tight text-white">PromptToInvoice</div>
              <div className="text-[11px] text-slate-400">Platform Operations</div>
            </div>
          </div>

          <nav aria-label="Platform admin navigation" className="mt-6 space-y-1">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="text-xs font-medium text-white">{ctx.user.name}</div>
          <div className="mt-1">
            <Badge variant="accent">{ctx.staff.roleName}</Badge>
          </div>
          <Link
            href="/select-workspace"
            className="mt-3 block rounded-md border border-white/15 px-2.5 py-1.5 text-center text-xs text-slate-200 hover:bg-white/10"
          >
            Exit Admin Console
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col p-2 sm:p-3">
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl bg-slate-50 text-slate-900 shadow-xl">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5 lg:hidden">
            <span className="text-sm font-semibold text-slate-900">Platform Admin · {ctx.staff.roleName}</span>
            <Link href="/select-workspace" className="text-xs font-medium text-indigo-700">
              Exit
            </Link>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 p-5 sm:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
