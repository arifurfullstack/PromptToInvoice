import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export default function CheckoutCancelPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Checkout Canceled</CardTitle>
          <CardDescription>No charge was made and your existing plan remains unchanged.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/select-workspace"
            className="inline-block rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Return to Workspace
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
