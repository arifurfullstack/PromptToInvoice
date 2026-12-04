import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export default function CheckoutSuccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Confirming Subscription</CardTitle>
          <CardDescription>
            Entitlements update automatically once Stripe&apos;s signed webhook is verified by our server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <p>
            Redirecting back to your workspace does not unlock paid features on its own; please
            check your Billing page for live server-confirmed subscription status.
          </p>
          <Link
            href="/select-workspace"
            className="inline-block rounded-md bg-indigo-700 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-800"
          >
            Return to Workspace
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
