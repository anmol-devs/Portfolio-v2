import { afterEach, describe, expect, it, vi } from "vitest";
import { resetServerEnvCacheForTests } from "@/lib/env.server";
import { hashIdentifier, sanitizeAuditMetadata } from "@/server/security/sensitive-data";
import { createMemoryRateLimiter } from "@/server/security/rate-limit/memory-limiter";
import { consumeRateLimit } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, isSameOriginRequest, readLimitedJson } from "@/server/security/request";
import { selectSessionsToRevoke } from "@/server/auth/session-limit";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCacheForTests();
});

describe("rate-limit policies", () => {
  it("uses the approved authentication and mutation budgets", () => {
    expect(RATE_LIMIT_POLICIES.login).toMatchObject({ limit: 5, windowSeconds: 15 * 60 });
    expect(RATE_LIMIT_POLICIES.totp).toMatchObject({ limit: 5, windowSeconds: 15 * 60 });
    expect(RATE_LIMIT_POLICIES.passwordReset).toMatchObject({ limit: 3, windowSeconds: 60 * 60 });
    expect(RATE_LIMIT_POLICIES.adminMutation).toMatchObject({ limit: 60, windowSeconds: 60 });
    expect(RATE_LIMIT_POLICIES.musicLyrics).toMatchObject({ limit: 120, windowSeconds: 60 });
  });

  it("blocks requests over the limit and resets after the window", async () => {
    let now = 1_000;
    const limiter = createMemoryRateLimiter(() => now);
    const policy = { id: "test", limit: 2, windowSeconds: 10 };
    await expect(limiter.consume("subject", policy)).resolves.toMatchObject({ success: true });
    await expect(limiter.consume("subject", policy)).resolves.toMatchObject({ success: true });
    await expect(limiter.consume("subject", policy)).resolves.toMatchObject({ success: false });
    now += 10_001;
    await expect(limiter.consume("subject", policy)).resolves.toMatchObject({ success: true });
  });

  it("isolates separate identifiers and policy prefixes", async () => {
    const limiter = createMemoryRateLimiter(() => 1_000);
    const policy = { id: "login", limit: 1, windowSeconds: 10 };
    await limiter.consume("first", policy);
    expect(await limiter.consume("second", policy)).toMatchObject({ success: true });
    expect(await limiter.consume("first", { ...policy, id: "totp" })).toMatchObject({ success: true });
  });

  it("uses the memory limiter for local production builds without Upstash", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/portfolio_test");
    vi.stubEnv("MONGODB_DB_NAME", "portfolio_test");
    vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    resetServerEnvCacheForTests();

    await expect(consumeRateLimit("local-production", { id: "local-production-test", limit: 1, windowSeconds: 60 })).resolves.toMatchObject({ success: true });
  });

  it("still fails closed for deployed production without Upstash", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://portfolio.example");
    vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/portfolio_test");
    vi.stubEnv("MONGODB_DB_NAME", "portfolio_test");
    vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    resetServerEnvCacheForTests();

    await expect(consumeRateLimit("deployed-production", { id: "deployed-production-test", limit: 1, windowSeconds: 60 })).rejects.toThrow("Upstash Redis credentials are required");
  });
});

describe("sensitive-data handling", () => {
  it("hashes identifiers deterministically without leaking the source value", () => {
    const first = hashIdentifier("person@example.com", "test-secret");
    const second = hashIdentifier("person@example.com", "test-secret");
    const differentSecret = hashIdentifier("person@example.com", "different-secret");
    expect(first).toBe(second);
    expect(first).not.toBe(differentSecret);
    expect(first).not.toContain("person@example.com");
    expect(first).toHaveLength(64);
  });

  it("removes credentials and bounds audit metadata", () => {
    expect(sanitizeAuditMetadata({ email: "person@example.com", password: "must-not-leak", nested: { sessionToken: "must-not-leak" }, reason: "x".repeat(400), count: 2 })).toEqual({ email: "person@example.com", password: "[redacted]", nested: { sessionToken: "[redacted]" }, reason: `${"x".repeat(240)}...`, count: 2 });
  });
});

describe("request validation", () => {
  it("extracts a valid forwarding address and rejects malformed values", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.4, 10.0.0.2" }))).toBe("203.0.113.4");
    expect(getClientIp(new Headers({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(getClientIp(new Headers({ "x-vercel-forwarded-for": "198.51.100.7, 10.0.0.1", "x-real-ip": "203.0.113.9" }))).toBe("198.51.100.7");
    expect(getClientIp(new Headers({ "x-forwarded-for": "not-an-ip" }))).toBe("unknown");
  });

  it("enforces JSON body limits even without a content-length header", async () => {
    const valid = await readLimitedJson(new Request("https://portfolio.example/api", { method: "POST", body: JSON.stringify({ ok: true }) }), 64);
    expect(valid).toEqual({ ok: true, data: { ok: true } });

    const oversized = await readLimitedJson(new Request("https://portfolio.example/api", { method: "POST", body: JSON.stringify({ text: "x".repeat(200) }) }), 64);
    expect(oversized).toEqual({ ok: false, reason: "too_large" });

    const invalid = await readLimitedJson(new Request("https://portfolio.example/api", { method: "POST", body: "{" }), 64);
    expect(invalid).toEqual({ ok: false, reason: "invalid" });
  });

  it("accepts only same-origin mutation requests", () => {
    expect(isSameOriginRequest(new Headers({ origin: "https://portfolio.example", host: "portfolio.example" }), "https://portfolio.example")).toBe(true);
    expect(isSameOriginRequest(new Headers({ origin: "https://attacker.example", host: "portfolio.example" }), "https://portfolio.example")).toBe(false);
    expect(isSameOriginRequest(new Headers({ host: "portfolio.example" }), "https://portfolio.example")).toBe(false);
  });

  it("accepts tunnel origins only when they match the request host", () => {
    expect(isSameOriginRequest(new Headers({
      origin: "https://preview.trycloudflare.com",
      host: "preview.trycloudflare.com",
      "x-forwarded-proto": "https",
    }), "https://portfolio.example")).toBe(true);
    expect(isSameOriginRequest(new Headers({
      origin: "https://attacker.example",
      "x-forwarded-host": "preview.trycloudflare.com",
      "x-forwarded-proto": "https",
    }), "https://portfolio.example")).toBe(false);
  });
});

describe("admin session limit", () => {
  it("keeps the two newest sessions and revokes expired candidates", () => {
    const sessions = [
      { id: "old", token: "old-token", createdAt: new Date("2026-01-01T00:00:00Z"), expiresAt: new Date("2026-12-01T00:00:00Z") },
      { id: "expired", token: "expired-token", createdAt: new Date("2026-01-03T00:00:00Z"), expiresAt: new Date("2026-01-04T00:00:00Z") },
      { id: "middle", token: "middle-token", createdAt: new Date("2026-01-02T00:00:00Z"), expiresAt: new Date("2026-12-01T00:00:00Z") },
      { id: "new", token: "new-token", createdAt: new Date("2026-01-04T00:00:00Z"), expiresAt: new Date("2026-12-01T00:00:00Z") }
    ];
    expect(selectSessionsToRevoke(sessions, 2, new Date("2026-02-01T00:00:00Z")).map((session) => session.token)).toEqual(["expired-token", "old-token"]);
  });
});
