import type { Metadata } from "next";
import { Badge } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "Privacy Notice (Draft)",
  description: "Draft privacy notice for PromptToInvoice pending qualified legal review."
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-5">
      <Badge variant="warning">Draft Policy v1.0.0 — Pending Legal Counsel Signoff</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Privacy Notice</h1>
      <p className="text-sm leading-relaxed text-slate-700">
        This draft privacy notice outlines PromptToInvoice&apos;s data-handling architecture prior to
        public launch. Final controller/processor terms, subprocessors, retention schedules, and
        international transfer mechanisms require qualified legal review before commercial activation.
      </p>
      <p className="text-sm leading-relaxed text-slate-700">
        Account credentials are hashed with scrypt, MFA secrets are encrypted at rest with AES-256-GCM,
        tenant data is isolated per workspace, and sensitive tokens or credentials are redacted from logs.
      </p>
    </div>
  );
}
