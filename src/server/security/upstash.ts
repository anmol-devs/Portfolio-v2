import "server-only";
import { Redis } from "@upstash/redis";
import type { SecondaryStorage } from "better-auth";
import { getUpstashEnv } from "@/lib/env.server";

const globalForRedis = globalThis as typeof globalThis & {
  __portfolioRedis?: Redis;
};

export function getUpstashRedis() {
  if (globalForRedis.__portfolioRedis) return globalForRedis.__portfolioRedis;
  const config = getUpstashEnv();
  if (!config) return null;

  const redis = new Redis({ url: config.url, token: config.token, automaticDeserialization: false });
  globalForRedis.__portfolioRedis = redis;
  return redis;
}

export function getAuthSecondaryStorage(): SecondaryStorage | undefined {
  const redis = getUpstashRedis();
  if (!redis) return undefined;

  return {
    async get(key) {
      return redis.get<string>(key);
    },
    async getAndDelete(key) {
      return redis.getdel<string>(key);
    },
    async set(key, value, ttl) {
      if (ttl && ttl > 0) return redis.set(key, value, { ex: ttl });
      return redis.set(key, value);
    },
    async delete(key) {
      await redis.del(key);
    },
    async increment(key, ttl) {
      const count = await redis.incr(key);
      if (count === 1 && ttl > 0) await redis.expire(key, ttl);
      return count;
    },
  };
}
