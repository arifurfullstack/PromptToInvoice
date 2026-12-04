import type { Metadata } from "next";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export const metadata: Metadata = {
  title: "Security",
  description: "Security architecture and controls implemented in PromptToInvoice."
};

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 space-y-6">
      <Badge variant="accent">Security Architecture</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        Security & tenant isolation by design
      </h1>
      <p className="text-sm leading-relaxed text-slate-600">
        We document only controls actually implemented in our architecture and do not claim
        third-party certifications that have not been formally completed.
      </p>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Authentication & Sessions</CardTitle></CardHeader>
          <CardContent className="text-xs leading-relaxed text-slate-600">
            scrypt password hashing, SHA-256 hashed server-side session tokens, HttpOnly cookies,
            RFC 6238 TOTP 2FA with AES-256-GCM encrypted secrets, single-use backup codes, and
            instant session revocation.
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Multi-Tenant Isolation</CardTitle></CardHeader>
          <CardContent className="text-xs leading-relaxed text-slate-600">
            Deny-by-default server-side RBAC on every workspace API, scoped 404 responses preventing
            cross-tenant probing, separate platform staff tables, and append-only redacted audit logs.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
