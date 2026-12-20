import { Redis } from "@upstash/redis";
import type { Store } from "./limits";

export function getStore(): Store | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const redis = new Redis({ url, token });
  return {
    incr: (key) => redis.incr(key),
    incrby: (key, n) => redis.incrby(key, n),
    expire: (key, seconds) => redis.expire(key, seconds),
  };
}
