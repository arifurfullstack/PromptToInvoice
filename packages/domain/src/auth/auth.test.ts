import { describe, expect, it } from "vitest";
import {
  buildOtpAuthUri,
  canManageWorkspaceRole,
  checkRateLimit,
  decryptSecret,
  encryptSecret,
  generateTotpCode,
  generateTotpSecret,
  hashPassword,
  hasStaffPermission,
  resetRateLimitBuckets,
  verifyPassword,
  verifyTotpCode
} from "../index.js";

describe("Phase 2 Auth Crypto, TOTP, Rate Limiting & Dual RBAC", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("StrongPass123!");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("StrongPass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123!", hash)).toBe(false);
  });

  it("encrypts and decrypts MFA secrets with AES-256-GCM", () => {
    const key = "super-secret-master-key-for-testing-32chars";
    const encrypted = encryptSecret("JBSWY3DPEHPK3PXP", key);
    expect(encrypted).not.toContain("JBSWY3DPEHPK3PXP");
    expect(decryptSecret(encrypted, key)).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decryptSecret(encrypted, "wrong-key")).toThrow();
  });

  it("generates and verifies RFC 6238 TOTP 6-digit codes", () => {
    const secret = generateTotpSecret();
    const uri = buildOtpAuthUri({
      issuer: "PromptToInvoice",
      accountName: "alex@example.com",
      secret
    });
    expect(uri).toContain("otpauth://totp/PromptToInvoice:alex%40example.com");

    const now = Date.now();
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, "000000", now)).toBe(false);
  });

  it("enforces sliding-window auth rate limiting", () => {
    resetRateLimitBuckets();
    const key = "login:test-ip";
    expect(checkRateLimit(key, 2, 60_000, 1000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000, 2000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000, 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("enforces separate platform staff permissions and workspace role hierarchy", () => {
    expect(hasStaffPermission("SUPER_ADMIN", "admin.staff.manage")).toBe(true);
    expect(hasStaffPermission("SUPPORT", "admin.billing.manage")).toBe(false);
    expect(hasStaffPermission("AUDITOR", "admin.audit.read")).toBe(true);
    expect(hasStaffPermission("AUDITOR", "admin.users.manage")).toBe(false);
    expect(hasStaffPermission("SALES_ADMIN", "admin.sales.manage")).toBe(true);
    expect(hasStaffPermission("BILLING_ADMIN", "admin.plans.manage")).toBe(true);

    expect(canManageWorkspaceRole("OWNER", "ADMIN")).toBe(true);
    expect(canManageWorkspaceRole("OWNER", "OWNER")).toBe(false);
    expect(canManageWorkspaceRole("ADMIN", "FINANCE")).toBe(true);
    expect(canManageWorkspaceRole("ADMIN", "ADMIN")).toBe(false);
    expect(canManageWorkspaceRole("MEMBER", "VIEWER")).toBe(false);
  });
});
