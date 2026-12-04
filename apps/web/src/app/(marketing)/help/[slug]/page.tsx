import { notFound } from "next/navigation";
import Link from "next/link";
import { HELP_ARTICLES } from "@/lib/help-articles";
import { Card, CardContent, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export default async function HelpArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = HELP_ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-6">
      <Link href="/help" className="text-xs font-medium text-indigo-700 hover:underline">
        ← Back to Help Center
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{article.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>{article.body}</p>
        </CardContent>
      </Card>
    </div>
  );
}
