"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@prompttoinvoice/ui";

export default function AcceptInvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [invite, setInvite] = useState<{ workspaceName: string; role: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/invitations/${encodeURIComponent(params.token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) setError(data?.error?.message ?? "Invalid invitation.");
        else setInvite(data.invitation);
      })
      .catch(() => setError("Unable to load invitation."));
  }, [params.token]);

  async function handleAccept() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/invitations/${encodeURIComponent(params.token)}`, {
        method: "POST"
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Unable to accept invitation.");
        return;
      }
      router.push(`/w/${data.workspaceId}/dashboard`);
    } catch {
      setError("Network error accepting invitation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace Invitation</CardTitle>
        <CardDescription>Join an existing PromptToInvoice workspace.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <div className="space-y-3">
            <p className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        ) : invite ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              You have been invited to join <strong>{invite.workspaceName}</strong> as{" "}
              <strong className="uppercase">{invite.role}</strong>.
            </p>
            <Button onClick={handleAccept} className="w-full" disabled={loading}>
              {loading ? "Joining workspace..." : "Accept invitation"}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Loading invitation...</p>
        )}
      </CardContent>
    </Card>
  );
}
