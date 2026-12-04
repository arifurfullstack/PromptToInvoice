export interface HelpArticle {
  slug: string;
  title: string;
  summary: string;
  body: string;
}

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: "getting-started",
    title: "Getting started & workspace onboarding",
    summary:
      "Create your account, verify your email, configure your primary business profile, and set your invoice numbering prefix.",
    body: "After registering and verifying your email address, guided onboarding creates your tenant workspace, assigns the Starter plan (5 issued invoices/month), initializes your primary legal business profile, and sets up your sequential invoice prefix."
  },
  {
    slug: "calculations-and-taxes",
    title: "Deterministic calculations & tax modes",
    summary:
      "How PromptToInvoice calculates exclusive, inclusive, exempt, and reverse-charge taxes with exact decimal rounding.",
    body: "All monetary totals are calculated using Decimal.js (ROUND_HALF_UP, Calculation Policy v1.0.0) and persisted in PostgreSQL NUMERIC columns. Tax rates are seller-confirmed—PromptToInvoice never invents statutory tax rates automatically."
  },
  {
    slug: "currencies-usd-eur",
    title: "USD & EUR currency separation",
    summary:
      "How multi-currency invoicing keeps receivables and reports accurate without hidden FX conversion.",
    body: "Each invoice has a single document currency (USD or EUR at launch). Payments and credit notes match the invoice currency, and dashboards report USD and EUR totals separately."
  },
  {
    slug: "security-and-2fa",
    title: "Account security, TOTP 2FA & sessions",
    summary:
      "Protect your workspace with two-factor authentication, backup codes, and active session revocation.",
    body: "Visit Settings → Security & 2FA inside your workspace to enroll any RFC 6238 authenticator app (1Password, Google Authenticator, Authy), save 8 single-use backup codes, and revoke active sessions instantly."
  }
];
