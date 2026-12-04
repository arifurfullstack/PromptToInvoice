import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@prompttoinvoice/db";
import { DomainError } from "@prompttoinvoice/domain";
import { requireWorkspaceAccess } from "@/lib/server/tenant";
import { WorkspaceShell } from "@/components/workspace-shell";

export const metadata: Metadata = {
  title: "Workspace",
  robots: { index: false, follow: false }
};

export default async function WorkspaceLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;

  let ctx;
  try {
    ctx = await requireWorkspaceAccess(workspaceId);
  } catch (err) {
    if (err instanceof DomainError && err.statusCode === 401) {
      redirect("/login");
    }
    notFound();
  }

  const memberships = await prisma.membership.findMany({
    where: { userId: ctx.user.id, status: "ACTIVE" },
    include: { workspace: true },
    orderBy: { createdAt: "asc" }
  });

  const workspaces = memberships
    .filter((m) => m.workspace.status !== "ARCHIVED")
    .map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      role: m.role
    }));

  return (
    <WorkspaceShell
      workspace={ctx.workspace}
      currentRole={ctx.membership.role}
      user={{ name: ctx.user.name, email: ctx.user.email }}
      workspaces={workspaces}
      hasStaffAccess={Boolean(ctx.staff)}
    >
      {children}
    </WorkspaceShell>
  );
}
