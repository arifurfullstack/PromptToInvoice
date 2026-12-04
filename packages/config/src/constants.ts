export const SUPPORTED_CURRENCIES = ["USD", "EUR"] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const CURRENCY_MINOR_UNITS: Record<SupportedCurrency, number> = {
  USD: 2,
  EUR: 2
};

export const CALCULATION_POLICY_VERSION = "1.0.0";
export const MAX_INVOICE_LINE_ITEMS = 100;
export const MAX_AI_PROMPT_CHARS = 8000;
