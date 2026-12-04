import { describe, expect, it } from "vitest";
import { parseServerEnv, redactValue } from "./index.js";

describe("packages/config env validation & redaction", () => {
  it("parses valid development env", () => {
    const env = parseServerEnv({
      NODE_ENV: "development",
      APP_URL: "http://localhost:3000",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db"
    });
    expect(env.NODE_ENV).toBe("development");
    expect(env.DATABASE_URL).toContain("postgresql://");
  });

  it("fails closed in production when BETTER_AUTH_SECRET is missing or short", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "production",
        APP_URL: "https://app.example.com",
        DATABASE_URL: "postgresql://user:pass@host:5432/db",
        BETTER_AUTH_SECRET: "too-short"
      })
    ).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("redacts sensitive keys recursively", () => {
    const redacted = redactValue({
      workspaceId: "ws_123",
      password: "secret-password",
      nested: { token: "abc", email: "user@example.com", safe: "ok" }
    }) as Record<string, unknown>;

    expect(redacted.workspaceId).toBe("ws_123");
    expect(redacted.password).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).token).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).email).toBe("[REDACTED]");
    expect((redacted.nested as Record<string, unknown>).safe).toBe("ok");
  });
});
