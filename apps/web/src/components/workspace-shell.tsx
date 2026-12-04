"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Badge, Button } from "@prompttoinvoice/ui";
import { useUiStore } from "@/stores/ui-store";
import {
  FileText,
  LayoutDashboard,
  Users,
  Settings,
  Shield,
  UserCircle,
  LogOut,
  Menu,
  X,
  Building2,
  ShieldAlert,
  Contact,
  Package,
  Percent,
  Sparkles,
  Receipt,
  BarChart3,
  CreditCard,
  FileSpreadsheet,
  Bell,
  LifeBuoy,
  KeyRound,
  Repeat,
  FileMinus2
} from "lucide-react";

interface WorkspaceSummary {
  id: string;
  name: string;
  role: string;
}

interface WorkspaceShellProps {
  workspace: {
    id: string;
    name: string;
    defaultCurrency: string;
  };
  currentRole: string;
  user: {
    name: string;
    email: string;
  };
  workspaces: WorkspaceSummary[];
  hasStaffAccess: boolean;
  children: React.ReactNode;
}

export function WorkspaceShell({
  workspace,
  currentRole,
  user,
  workspaces,
  hasStaffAccess,
  children
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { mobileNavOpen, setMobileNavOpen } = useUiStore();

  const navItems = [
    { href: `/w/${workspace.id}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
    { href: `/w/${workspace.id}/invoices`, label: "Invoices", icon: FileText },
    { href: `/w/${workspace.id}/credit-notes`, label: "Credit Notes", icon: FileMinus2 },
    { href: `/w/${workspace.id}/quotes`, label: "Quotes", icon: FileSpreadsheet },
    { href: `/w/${workspace.id}/recurring`, label: "Recurring", icon: Repeat },
    { href: `/w/${workspace.id}/ai`, label: "AI Drafts", icon: Sparkles },
    { href: `/w/${workspace.id}/clients`, label: "Clients", icon: Contact },
    { href: `/w/${workspace.id}/catalog`, label: "Catalog", icon: Package },
    { href: `/w/${workspace.id}/payments`, label: "Payments", icon: Receipt },
    { href: `/w/${workspace.id}/reports`, label: "Reports", icon: BarChart3 },
    { href: `/w/${workspace.id}/reminders`, label: "Reminders", icon: Bell },
    { href: `/w/${workspace.id}/businesses`, label: "Businesses", icon: Building2 },
    { href: `/w/${workspace.id}/settings/taxes`, label: "Tax Codes", icon: Percent },
    { href: `/w/${workspace.id}/team`, label: "Team & Roles", icon: Users },
    { href: `/w/${workspace.id}/support`, label: "Support", icon: LifeBuoy },
    { href: `/w/${workspace.id}/settings/billing`, label: "Billing & Plan", icon: CreditCard },
    { href: `/w/${workspace.id}/settings/api`, label: "API Keys", icon: KeyRound },
    { href: `/w/${workspace.id}/settings/workspace`, label: "Workspace Settings", icon: Settings },
    { href: `/w/${workspace.id}/settings/profile`, label: "Account Profile", icon: UserCircle },
    { href: `/w/${workspace.id}/settings/security`, label: "Security & 2FA", icon: Shield }
  ];

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-700 text-white">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold tracking-tight">PromptToInvoice</span>
        </div>

        <div className="border-b border-slate-200 p-4">
          <label htmlFor="ws-switcher" className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Active Workspace
          </label>
          <select
            id="ws-switcher"
            value={workspace.id}
            onChange={(e) => {
              if (e.target.value === "__manage__") {
                router.push("/select-workspace");
              } else {
                router.push(`/w/${e.target.value}/dashboard`);
              }
            }}
            className="mt-1.5 block w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm font-medium text-slate-900"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
            <option value="__manage__">+ Create / Switch Workspace</option>
          </select>
          <div className="mt-2 flex items-center justify-between">
            <Badge variant="accent">{currentRole}</Badge>
            <span className="font-mono text-xs text-slate-500">{workspace.defaultCurrency}</span>
          </div>
        </div>

        <nav aria-label="Workspace navigation" className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}

          {hasStaffAccess ? (
            <div className="pt-4">
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <ShieldAlert className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                Platform Admin Console
              </Link>
            </div>
          ) : null}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="truncate text-sm font-medium text-slate-900">{user.name}</div>
          <div className="truncate text-xs text-slate-500">{user.email}</div>
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 lg:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="truncate text-sm font-semibold text-slate-900">{workspace.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/select-workspace"
              className="hidden text-xs font-medium text-slate-600 hover:text-slate-900 sm:inline"
            >
              All workspaces
            </Link>
            <Badge variant="neutral">{currentRole}</Badge>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen ? (
          <div className="border-b border-slate-200 bg-white p-4 lg:hidden">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </Button>
            </nav>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
