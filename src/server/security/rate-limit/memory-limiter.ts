import type { RateLimitPolicy } from "@/server/security/rate-limit/policies";

export type RateLimitDecision = {
  success: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

type Entry = {
  count: number;
  resetAt: number;
};

export function createMemoryRateLimiter(now: () => number = Date.now) {
  const entries = new Map<string, Entry>();

  return {
    async consume(subject: string, policy: RateLimitPolicy): Promise<RateLimitDecision> {
      const currentTime = now();
      const key = `${policy.id}:${subject}`;
      const existing = entries.get(key);
      const entry = existing && existing.resetAt > currentTime
        ? existing
        : { count: 0, resetAt: currentTime + policy.windowSeconds * 1_000 };

      entry.count += 1;
      entries.set(key, entry);

      if (entries.size > 5_000) {
        for (const [entryKey, value] of entries) {
          if (value.resetAt <= currentTime) entries.delete(entryKey);
        }
      }

      return {
        success: entry.count <= policy.limit,
        limit: policy.limit,
        remaining: Math.max(policy.limit - entry.count, 0),
        resetAt: entry.resetAt,
      };
    },
  };
}
