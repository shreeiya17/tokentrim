import { describe, expect, it } from "vitest";
import { dailyCapMicro, rateLimit, reserveSpend, settleSpend, spendKey, type Store } from "./limits";

function memoryStore(): Store & { data: Map<string, number> } {
  const data = new Map<string, number>();
  return {
    data,
    incr: async (k) => {
      data.set(k, (data.get(k) ?? 0) + 1);
      return data.get(k) as number;
    },
    incrby: async (k, n) => {
      data.set(k, (data.get(k) ?? 0) + n);
      return data.get(k) as number;
    },
    expire: async () => 1,
  };
}

describe("rate limiting", () => {
  it("allows requests up to the limit and blocks the next one", async () => {
    const s = memoryStore();
    const now = 1_000_000_000_000;
    for (let i = 0; i < 3; i++) expect((await rateLimit(s, "leads", "1.1.1.1", 3, 3600, now)).allowed).toBe(true);
    expect((await rateLimit(s, "leads", "1.1.1.1", 3, 3600, now)).allowed).toBe(false);
  });

  it("tracks each IP separately and resets in the next window", async () => {
    const s = memoryStore();
    const now = 1_000_000_000_000;
    await rateLimit(s, "leads", "1.1.1.1", 1, 3600, now);
    expect((await rateLimit(s, "leads", "2.2.2.2", 1, 3600, now)).allowed).toBe(true);
    expect((await rateLimit(s, "leads", "1.1.1.1", 1, 3600, now + 3_700_000)).allowed).toBe(true);
  });
});

describe("daily spend cap", () => {
  it("refuses a call that would pass the cap and gives the reservation back", async () => {
    const s = memoryStore();
    expect(await reserveSpend(s, 3000, 1500)).toBe(true);
    expect(await reserveSpend(s, 3000, 1500)).toBe(true);
    expect(await reserveSpend(s, 3000, 1500)).toBe(false);
    expect(s.data.get(spendKey())).toBe(3000);
  });

  it("replaces the reservation with the real cost", async () => {
    const s = memoryStore();
    await reserveSpend(s, 100_000, 1500);
    await settleSpend(s, 1500, 400);
    expect(s.data.get(spendKey())).toBe(400);
  });

  it("clamps the configured cap to the five dollar ceiling", () => {
    expect(dailyCapMicro("2")).toBe(2_000_000);
    expect(dailyCapMicro("50")).toBe(5_000_000);
    expect(dailyCapMicro(undefined)).toBe(2_000_000);
    expect(dailyCapMicro("abc")).toBe(2_000_000);
  });
});
