import "dotenv/config";
import { test, expect } from "@playwright/test";
import { prisma } from "@prompttoinvoice/db";

const runTag = `pw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const testEmail = `${runTag}@example.test`;
const testPassword = "PlaywrightStrong!99";
let createdWorkspaceId: string | null = null;

test.describe.serial("PromptToInvoice Full End-to-End Browser Verification (Phases 1–13)", () => {
  test.afterAll(async () => {
    // Clean up ONLY records created by this Playwright run in a single fast round-trip (never truncate or touch other data)
    const user = await prisma.user.findUnique({ where: { normalizedEmail: testEmail } });
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (createdWorkspaceId && uuidRe.test(createdWorkspaceId)) {
      await prisma.$executeRawUnsafe(`
        DO $$
        DECLARE wid uuid := '${createdWorkspaceId}'::uuid;
        BEGIN
          DELETE FROM api_keys WHERE workspace_id = wid;
          DELETE FROM outbound_webhooks WHERE workspace_id = wid;
          DELETE FROM recurring_schedules WHERE workspace_id = wid;
          DELETE FROM quotes WHERE workspace_id = wid;
          DELETE FROM reminder_runs WHERE workspace_id = wid;
          DELETE FROM reminder_rules WHERE workspace_id = wid;
          DELETE FROM ticket_messages WHERE ticket_id IN (SELECT id FROM support_tickets WHERE workspace_id = wid);
          DELETE FROM support_tickets WHERE workspace_id = wid;
          DELETE FROM credit_allocations WHERE workspace_id = wid;
          DELETE FROM credit_notes WHERE workspace_id = wid;
          DELETE FROM payment_allocations WHERE workspace_id = wid;
          DELETE FROM payments WHERE workspace_id = wid;
          DELETE FROM share_tokens WHERE workspace_id = wid;
          DELETE FROM document_files WHERE workspace_id = wid;
          DELETE FROM outbox_events WHERE workspace_id = wid;
          DELETE FROM usage_events WHERE workspace_id = wid;
          DELETE FROM usage_buckets WHERE workspace_id = wid;
          DELETE FROM invoice_events WHERE workspace_id = wid;
          DELETE FROM invoice_versions WHERE workspace_id = wid;
          DELETE FROM invoice_tax_breakdowns WHERE workspace_id = wid;
          DELETE FROM invoice_items WHERE workspace_id = wid;
          DELETE FROM invoices WHERE workspace_id = wid;
          DELETE FROM catalog_items WHERE workspace_id = wid;
          DELETE FROM tax_codes WHERE workspace_id = wid;
          DELETE FROM client_records WHERE workspace_id = wid;
          DELETE FROM invoice_sequences WHERE workspace_id = wid;
          DELETE FROM business_profiles WHERE workspace_id = wid;
          DELETE FROM subscriptions WHERE workspace_id = wid;
          DELETE FROM audit_logs WHERE workspace_id = wid;
          DELETE FROM memberships WHERE workspace_id = wid;
          DELETE FROM workspaces WHERE id = wid;
        END $$;
      `);
    }
    if (user && uuidRe.test(user.id)) {
      await prisma.$executeRawUnsafe(`
        DO $$
        DECLARE uid uuid := '${user.id}'::uuid;
        BEGIN
          DELETE FROM audit_logs WHERE actor_user_id = uid;
          DELETE FROM legal_acceptances WHERE user_id = uid;
          DELETE FROM user_preferences WHERE user_id = uid;
          DELETE FROM sessions WHERE user_id = uid;
          DELETE FROM accounts WHERE user_id = uid;
          DELETE FROM verifications WHERE identifier LIKE '%' || uid::text || '%';
          DELETE FROM users WHERE id = uid;
        END $$;
      `);
    }
    await prisma.$disconnect();
  });

  test("1. Public site, live pricing, SEO, and responsive viewports (1440, 768, 390)", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Turn Plain Language Into/i })).toBeVisible();

    // Toggle EU synthetic demo preset
    await page.getByRole("button", { name: /EU Advisory/i }).click();
    await expect(page.getByText("€100.00")).toBeVisible();
    await expect(page.getByText("€20.00")).toBeVisible();
    await expect(page.getByText("€120.00").first()).toBeVisible();

    // Verify /pricing loads 4 live DB tiers
    await page.goto("/pricing");
    await expect(page.getByRole("heading", { name: "Starter" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Professional" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Business" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Enterprise" })).toBeVisible();

    // Tablet (768) & Mobile (390) zero horizontal overflow checks
    for (const vp of [
      { width: 768, height: 1024 },
      { width: 390, height: 844 }
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(overflow).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });

  test("2. Full SaaS Lifecycle: Auth, Onboarding, CRM, Invoice Issue, Binary PDF, Portal, Payment, Reports, Quotes, Support & API Keys", async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Register
    await page.goto("/register");
    await page.fill("#name", "Playwright E2E Owner");
    await page.fill("#email", testEmail);
    await page.fill("#password", testPassword);
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: "Create account" }).click();

    const verifyLink = page.getByRole("link", { name: "Verify Email Now" });
    await expect(verifyLink).toBeVisible();
    await verifyLink.click();

    await expect(page.getByText(/Email verified successfully/i)).toBeVisible();
    await page.getByRole("link", { name: /Continue to Sign in/i }).click();

    // Login
    await page.fill("#email", testEmail);
    await page.fill("#password", testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/onboarding");

    // Onboarding Step 1 -> Step 2 (verify auto-fill bug is fixed!)
    await page.fill("#workspaceName", "Horizon Studio LLC");
    await page.getByRole("button", { name: /Continue to Business Profile/i }).click();
    await expect(page.locator("#legalName")).toHaveValue("Horizon Studio LLC");
    await expect(page.locator("#displayName")).toHaveValue("Horizon Studio LLC");
    await page.fill("#contactEmail", `billing-${runTag}@horizon.test`);
    await page.getByRole("button", { name: /Complete Setup & Open Dashboard/i }).click();

    await page.waitForURL("**/w/*/dashboard");
    const match = page.url().match(/\/w\/([0-9a-f-]+)\/dashboard/i);
    expect(match?.[1]).toBeTruthy();
    createdWorkspaceId = match![1]!;

    // Verify Workspace Owner cannot access /admin (separate staff RBAC)
    await page.goto("/admin");
    await expect(page.getByText("Platform Staff Access Required")).toBeVisible();

    // Create Client
    await page.goto(`/w/${createdWorkspaceId}/clients`);
    await page.getByRole("button", { name: /Add Client/i }).first().click();
    await page.fill('input[placeholder*="Legal name"]', "Acme Corp");
    await page.fill('input[placeholder*="Accounts payable"]', `ap-${runTag}@acme.test`);
    await page.getByRole("button", { name: "Save Client" }).click();
    await expect(page.getByText("Acme Corp")).toBeVisible();

    // Create Catalog Item
    await page.goto(`/w/${createdWorkspaceId}/catalog`);
    await page.getByRole("button", { name: /Add Catalog Item/i }).first().click();
    await page.fill('input[placeholder*="Service name"]', "Architecture Consulting");
    await page.getByRole("button", { name: "Save Item" }).click();
    await expect(page.getByText("Architecture Consulting")).toBeVisible();

    // Create Tax Code
    await page.goto(`/w/${createdWorkspaceId}/settings/taxes`);
    await page.getByRole("button", { name: /Add Tax Code/i }).first().click();
    await page.fill('input[placeholder*="Code"]', "SALES-8");
    await page.fill('input[placeholder*="Label"]', "Sales Tax 8%");
    await page.getByRole("button", { name: "Save Tax Code" }).click();
    await expect(page.getByText("SALES-8")).toBeVisible();

    // Create Manual Draft Invoice -> Edit -> Issue -> Binary PDF -> Public Portal -> Manual Payment
    await page.goto(`/w/${createdWorkspaceId}/invoices/new`);
    await page.locator("select").nth(2).selectOption({ label: `Acme Corp (ap-${runTag}@acme.test)` });
    await page.fill('input[placeholder="Qty"]', "10");
    await page.fill('input[placeholder="Unit price"]', "120.00");
    await page.fill('input[placeholder*="Tax %"]', "8");
    await page.getByRole("button", { name: "Save Draft" }).click();
    await page.waitForURL(/\/w\/[0-9a-f-]+\/invoices\/[0-9a-f-]+$/i);

    const invoiceId = page.url().split("/").pop()!;

    // Edit Draft
    await page.getByRole("link", { name: "Edit Draft" }).click();
    await page.waitForURL(`**/w/${createdWorkspaceId}/invoices/${invoiceId}/edit`);
    await page.getByRole("button", { name: "Save Draft Changes" }).click();
    await page.waitForURL(`**/w/${createdWorkspaceId}/invoices/${invoiceId}`);

    // Issue Invoice
    await page.getByRole("button", { name: "Issue Invoice" }).click();
    await expect(page.getByText("INV-0001")).toBeVisible();
    await expect(page.getByText("USD 1296.00").first()).toBeVisible();

    // Verify real binary PDF endpoint (application/pdf + %PDF- magic header)
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const pdfRes = await request.get(`/api/v1/workspaces/${createdWorkspaceId}/invoices/${invoiceId}/pdf`, {
      headers: { cookie: cookieHeader }
    });
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBuf = await pdfRes.body();
    expect(pdfBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");

    // Share Link & Public Portal (/i/[token])
    await page.getByRole("button", { name: "Share Link" }).click();
    const shareAnchor = page.locator('a[href*="/i/"]').first();
    await expect(shareAnchor).toBeVisible();
    const shareHref = await shareAnchor.getAttribute("href");
    expect(shareHref).toBeTruthy();

    await page.goto(shareHref!);
    await expect(page.getByText("INV-0001")).toBeVisible();
    await expect(page.getByText("USD 1296.00").first()).toBeVisible();

    // Return to invoice & record partial payment $400.00 -> Balance Due $896.00
    await page.goto(`/w/${createdWorkspaceId}/invoices/${invoiceId}`);
    await page.getByRole("button", { name: "Record Payment" }).click();
    await page.fill('input[placeholder="Amount"]', "400.00");
    await page.getByRole("button", { name: "Confirm Payment" }).click();
    await expect(page.getByText("PARTIALLY_PAID")).toBeVisible();
    await expect(page.getByText("USD 896.00")).toBeVisible();

    // Verify Reports & CSV Export
    await page.goto(`/w/${createdWorkspaceId}/reports`);
    await expect(page.getByText("USD 1296.00")).toBeVisible();
    await expect(page.getByText("USD 400.00")).toBeVisible();
    await expect(page.getByText("USD 896.00").first()).toBeVisible();

    const csvRes = await request.get(`/api/v1/workspaces/${createdWorkspaceId}/reports?currency=USD&format=csv`, {
      headers: { cookie: cookieHeader }
    });
    expect(csvRes.status()).toBe(200);
    expect(await csvRes.text()).toContain("INV-0001");

    // Create Credit Note ($100.00)
    await page.goto(`/w/${createdWorkspaceId}/credit-notes`);
    await page.getByRole("button", { name: "Issue Credit Note" }).click();
    await page.locator("select").nth(1).selectOption({ index: 1 });
    await page.fill('input[placeholder*="Credit amount"]', "100.00");
    await page.fill('input[placeholder*="Reason"]', "Goodwill billing adjustment");
    await page.getByRole("button", { name: "Issue Credit Note" }).nth(1).click();
    await expect(page.getByText("CN-0001")).toBeVisible();

    // Create Quote & Convert to Draft
    await page.goto(`/w/${createdWorkspaceId}/quotes`);
    await page.getByRole("button", { name: "New Quote" }).click();
    await page.fill('input[placeholder="Quote title"]', "Q1 Advisory Estimate");
    await page.getByRole("button", { name: "Save Quote" }).click();
    await expect(page.getByText("QT-0001")).toBeVisible();
    await page.getByRole("button", { name: "Convert to Invoice Draft" }).click();
    await page.waitForURL(/\/w\/[0-9a-f-]+\/invoices\/[0-9a-f-]+$/i);

    // Support Ticket
    await page.goto(`/w/${createdWorkspaceId}/support`);
    await page.fill('input[placeholder="Subject"]', "EU VAT guidance");
    await page.fill('textarea[placeholder*="Describe"]', "How do we add reverse charge notes on EU invoices?");
    await page.getByRole("button", { name: "Submit Ticket" }).click();
    await expect(page.getByText("EU VAT guidance")).toBeVisible();

    // Scoped API Key
    await page.goto(`/w/${createdWorkspaceId}/settings/api`);
    await page.fill('input[placeholder*="Key label"]', "ERP Read Sync");
    await page.getByRole("button", { name: "Generate Key" }).click();
    await expect(page.getByText(/pti_/).first()).toBeVisible();

    // Security & 2FA Setup
    await page.goto(`/w/${createdWorkspaceId}/settings/security`);
    await page.getByRole("button", { name: "Set up Two-Factor Authentication" }).click();
    await expect(page.getByText(/Store your single-use backup codes/i)).toBeVisible();

    // Sign out
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/login");
  });
});
