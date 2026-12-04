import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";
import { HELP_ARTICLES } from "@/lib/help-articles";

export const metadata: Metadata = {
  title: "Help Center",
  description: "Guides on account setup, deterministic tax calculations, currencies, and security."
};

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <Badge variant="accent">Help Center</Badge>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
        Documentation & guides
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Clear operational guidance for setting up and running your PromptToInvoice workspace.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {HELP_ARTICLES.map((a) => (
          <Link key={a.slug} href={`/help/${a.slug}`}>
            <Card className="h-full transition-colors hover:border-indigo-300">
              <CardHeader>
                <CardTitle className="text-base">{a.title}</CardTitle>
                <CardDescription className="mt-1 leading-relaxed">{a.summary}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
