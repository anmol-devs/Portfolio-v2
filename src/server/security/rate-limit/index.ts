import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { getServerEnv } from "@/lib/env.server";
import { createMemoryRateLimiter, type RateLimitDecision } from "@/server/security/rate-limit/memory-limiter";
import type { RateLimitPolicy } from "@/server/security/rate-limit/policies";
import { hashIdentifier } from "@/server/security/sensitive-data";
import { getUpstashRedis } from "@/server/security/upstash";

function isLocalSiteRuntime(siteUrl: string) {
  try {
    const hostname = new URL(siteUrl).hostname;
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
  } catch {
    return false;
  }
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __portfolioMemoryRateLimiter?: ReturnType<typeof createMemoryRateLimiter>;
  __portfolioUpstashLimiters?: Map<string, Ratelimit>;
};

function memoryLimiter() {
  globalForRateLimit.__portfolioMemoryRateLimiter ??= createMemoryRateLimiter();
  return globalForRateLimit.__portfolioMemoryRateLimiter;
}

export function rateLimitSubject(value: string) {
  const env = getServerEnv();
  return hashIdentifier(value, env.BETTER_AUTH_SECRET ?? "local-development-rate-limit");
}

export async function consumeRateLimit(subject: string, policy: RateLimitPolicy): Promise<RateLimitDecision> {
  const redis = getUpstashRedis();
  if (!redis) {
    const env = getServerEnv();
    if (env.NODE_ENV === "production" && !isLocalSiteRuntime(env.NEXT_PUBLIC_SITE_URL)) {
      throw new Error("Upstash Redis credentials are required for rate limiting in production.");
    }
    return memoryLimiter().consume(subject, policy);
  }

  globalForRateLimit.__portfolioUpstashLimiters ??= new Map();
  let limiter = globalForRateLimit.__portfolioUpstashLimiters.get(policy.id);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(policy.limit, `${policy.windowSeconds} s`),
      prefix: `portfolio:ratelimit:${policy.id}`,
      analytics: false,
    });
    globalForRateLimit.__portfolioUpstashLimiters.set(policy.id, limiter);
  }

  const result = await limiter.limit(subject);
  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    resetAt: result.reset,
  };
}
