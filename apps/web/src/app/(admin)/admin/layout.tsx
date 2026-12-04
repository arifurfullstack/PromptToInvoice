import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/server/session";
import { hasStaffPermission } from "@prompttoinvoice/domain";
import { Badge } from "@prompttoinvoice/ui";
import { ShieldAlert } from "lucide-react";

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
        <div className="max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-xs">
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
    { href: "/admin", label: "Overview", allowed: hasStaffPermission(role, "admin.overview.read") },
    { href: "/admin/super", label: "Super Admin", allowed: hasStaffPermission(role, "admin.staff.manage") },
    { href: "/admin/billing", label: "Billing", allowed: hasStaffPermission(role, "admin.billing.read") },
    { href: "/admin/sales", label: "Sales", allowed: hasStaffPermission(role, "admin.sales.read") },
    { href: "/admin/support", label: "Support", allowed: hasStaffPermission(role, "admin.support.read") },
    { href: "/admin/customer-success", label: "Customer Success", allowed: hasStaffPermission(role, "admin.customer_success.read") },
    { href: "/admin/audit", label: "Audit Trail", allowed: hasStaffPermission(role, "admin.audit.read") }
  ].filter((item) => item.allowed);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-indigo-400" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight">PromptToInvoice Platform Admin</span>
            <Badge variant="accent">{ctx.staff.roleName}</Badge>
          </div>
          <nav aria-label="Platform admin navigation" className="flex flex-wrap items-center gap-4 text-xs">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="text-slate-300 hover:text-white">
                {item.label}
              </Link>
            ))}
            <Link href="/select-workspace" className="rounded border border-slate-700 px-2.5 py-1 text-slate-200 hover:bg-slate-800">
              Exit Admin
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
