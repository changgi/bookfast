import { describe, expect, it } from "vitest";
import {
  COIN_PACKS,
  DEFAULT_UNLOCK_COST,
  PASS_PLANS,
  PRODUCTS,
  PRODUCT_KINDS,
  booksPerPack,
  grantForKind,
  isCoinPack,
  isPassPlan,
  isProductKind,
  kindForProductId,
  productEnvFor,
} from "@/lib/plans";

describe("plans", () => {
  it("has 5 product kinds: 3 coin packs + 2 passes", () => {
    expect(PRODUCT_KINDS).toEqual(["coins_100", "coins_300", "coins_700", "pass_30d", "pass_365d"]);
    expect(COIN_PACKS.length).toBe(3);
    expect(PASS_PLANS.length).toBe(2);
    expect(DEFAULT_UNLOCK_COST).toBe(50);
  });

  it("coin packs carry paid + bonus coins and per-book pricing", () => {
    expect(COIN_PACKS[0]).toMatchObject({ paidCoins: 100, bonusCoins: 0, priceUsd: 4.99 });
    expect(COIN_PACKS[1]).toMatchObject({ paidCoins: 300, bonusCoins: 30, priceUsd: 12.99 });
    expect(COIN_PACKS[2]).toMatchObject({ paidCoins: 700, bonusCoins: 140, priceUsd: 24.99 });
    expect(COIN_PACKS.map(booksPerPack)).toEqual([2, 6, 16]);
    for (const p of COIN_PACKS) {
      expect(p.perBookKrw).toBeLessThan(2500);
    }
  });

  it("passes are 30 and 365 days", () => {
    expect(PASS_PLANS.map((p) => p.days)).toEqual([30, 365]);
    expect(PASS_PLANS.map((p) => p.priceUsd)).toEqual([9.99, 49.99]);
    expect(PASS_PLANS.map((p) => p.priceKrw)).toEqual([9900, 49900]);
  });

  it("grantForKind matches product type", () => {
    expect(grantForKind("coins_100")).toEqual({ paidCoins: 100, bonusCoins: 0, passDays: 0 });
    expect(grantForKind("coins_700")).toEqual({ paidCoins: 700, bonusCoins: 140, passDays: 0 });
    expect(grantForKind("pass_30d")).toEqual({ paidCoins: 0, bonusCoins: 0, passDays: 30 });
    expect(grantForKind("pass_365d")).toEqual({ paidCoins: 0, bonusCoins: 0, passDays: 365 });
  });

  it("kindForProductId reverse maps env product ids", () => {
    const env = {
      POLAR_PRODUCT_ID_COINS_100: "aaa",
      POLAR_PRODUCT_ID_PASS_30D: "bbb",
    };
    expect(kindForProductId("aaa", env)).toBe("coins_100");
    expect(kindForProductId("bbb", env)).toBe("pass_30d");
    expect(kindForProductId("zzz", env)).toBeNull();
    expect(kindForProductId(null, env)).toBeNull();
  });

  it("productEnvFor matches the product definitions", () => {
    expect(productEnvFor("coins_100")).toBe("POLAR_PRODUCT_ID_COINS_100");
    expect(productEnvFor("pass_365d")).toBe("POLAR_PRODUCT_ID_PASS_365D");
  });

  it("type guards", () => {
    expect(isCoinPack(PRODUCTS.coins_300)).toBe(true);
    expect(isCoinPack(PRODUCTS.pass_30d)).toBe(false);
    expect(isPassPlan(PRODUCTS.pass_365d)).toBe(true);
    expect(isProductKind("coins_100")).toBe(true);
    expect(isProductKind("coins_999")).toBe(false);
  });
});
