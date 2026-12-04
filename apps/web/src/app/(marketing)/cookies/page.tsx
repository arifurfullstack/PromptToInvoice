import type { Metadata } from "next";
import { Badge } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "Cookie Policy (Draft)",
  description: "Essential authentication cookies used by PromptToInvoice."
};

export default function CookiesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-5">
      <Badge variant="warning">Draft Policy v1.0.0 — Pending Legal Counsel Signoff</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Cookie Policy</h1>
      <p className="text-sm leading-relaxed text-slate-700">
        PromptToInvoice uses strictly necessary HttpOnly, SameSite=Lax cookies (`pti_session`,
        `pti_mfa_challenge`, `pti_oauth_state`) for authentication, CSRF protection, and session
        security. No third-party advertising trackers are loaded on authenticated, admin, or client
        portal routes.
      </p>
    </div>
  );
}
