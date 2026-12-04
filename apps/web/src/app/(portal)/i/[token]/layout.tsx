import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Invoice Portal",
  robots: { index: false, follow: false }
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-white text-slate-900">{children}</div>;
}
