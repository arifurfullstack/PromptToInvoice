import React from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "./index.js";

function ComponentWorkbench() {
  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px" }}>
      <header style={{ marginBottom: 32, borderBottom: "1px solid #e2e8f0", paddingBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>PromptToInvoice UI Workbench</h1>
        <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 14 }}>
          Isolated Vite component development environment (Next.js Turbopack remains the production bundler).
        </p>
      </header>

      <section style={{ display: "grid", gap: 24 }}>
        <Card>
          <CardHeader>
            <CardTitle>Buttons</CardTitle>
            <CardDescription>Primary, secondary, outline, ghost, and destructive variants.</CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <Button variant="primary">Primary Action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button disabled>Disabled</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status Badges</CardTitle>
            <CardDescription>Document, delivery, and settlement states.</CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Badge variant="neutral">Draft</Badge>
              <Badge variant="accent">Issued</Badge>
              <Badge variant="success">Paid</Badge>
              <Badge variant="warning">Partially Paid</Badge>
              <Badge variant="danger">Overdue</Badge>
            </div>
          </CardContent>
        </Card>

        <EmptyState
          title="No invoices issued yet"
          description="Create your first invoice manually or describe your work to generate a validated draft."
          action={<Button variant="primary">Create Invoice</Button>}
        />
      </section>
    </main>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <ComponentWorkbench />
    </React.StrictMode>
  );
}
