/** Minimal key-value store used for rate limits and the spend counter. Backed by Upstash Redis in production. */
export interface Store {
  incr(key: string): Promise<number>;
  incrby(key: string, n: number): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;
}

export const MICRO = 1_000_000;

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** Fixed-window rate limit per bucket and IP. */
export async function rateLimit(
  store: Store,
  bucket: string,
  ip: string,
  limit: number,
  windowSec: number,
  now: number = Date.now(),
): Promise<{ allowed: boolean; remaining: number }> {
  const windowId = Math.floor(now / 1000 / windowSec);
  const key = `rl:${bucket}:${ip}:${windowId}`;
  const count = await store.incr(key);
  if (count === 1) await store.expire(key, windowSec * 2);
  return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}

/** Daily cap in micro-dollars. Defaults to $2 and can never exceed the $5 ceiling. */
export function dailyCapMicro(raw: string | undefined): number {
  const value = Number(raw);
  const usd = Number.isFinite(value) && value > 0 ? value : 2;
  return Math.round(Math.min(usd, 5) * MICRO);
}

export function spendKey(now: number = Date.now()): string {
  return `spend:${new Date(now).toISOString().slice(0, 10)}`;
}

/** Reserves the worst-case cost of one call before it is made. Returns false when the daily cap would be exceeded. */
export async function reserveSpend(store: Store, capMicro: number, reserveMicro: number, now?: number): Promise<boolean> {
  const key = spendKey(now);
  const total = await store.incrby(key, reserveMicro);
  if (total === reserveMicro) await store.expire(key, 172_800);
  if (total > capMicro) {
    await store.incrby(key, -reserveMicro);
    return false;
  }
  return true;
}

/** Replaces the reservation with the real cost once the call has finished. */
export async function settleSpend(store: Store, reserveMicro: number, actualMicro: number, now?: number): Promise<void> {
  await store.incrby(spendKey(now), actualMicro - reserveMicro);
}
