import { describe, expect, it } from "vitest";
import { EMPTY_WALLET, isEntitled, resolveAccess, totalCoins, walletPayload } from "@/lib/server/access";

const NOW = Date.parse("2026-12-26T12:00:00Z");

describe("server access", () => {
  it("totalCoins adds paid and bonus", () => {
    expect(totalCoins({ paidCoins: 50, bonusCoins: 20, passExpiresAt: null })).toBe(70);
    expect(totalCoins(EMPTY_WALLET)).toBe(0);
  });

  it("resolveAccess: free → pass → unlocked → locked", () => {
    const wallet = { paidCoins: 0, bonusCoins: 0, passExpiresAt: "2026-12-31T00:00:00Z" };
    expect(resolveAccess({ free: true, wallet: null, unlockedBookIds: [], bookId: "b1", now: NOW })).toBe("free");
    expect(resolveAccess({ free: false, wallet, unlockedBookIds: [], bookId: "b1", now: NOW })).toBe("pass");
    expect(
      resolveAccess({ free: false, wallet: null, unlockedBookIds: ["b1"], bookId: "b1", now: NOW }),
    ).toBe("unlocked");
    expect(resolveAccess({ free: false, wallet: null, unlockedBookIds: [], bookId: "b1", now: NOW })).toBe("locked");
    expect(
      resolveAccess({
        free: false,
        wallet: { paidCoins: 0, bonusCoins: 0, passExpiresAt: "2026-12-01T00:00:00Z" },
        unlockedBookIds: [],
        bookId: "b1",
        now: NOW,
      }),
    ).toBe("locked");
  });

  it("isEntitled is false only for locked", () => {
    expect(isEntitled("locked")).toBe(false);
    expect(isEntitled("free")).toBe(true);
    expect(isEntitled("pass")).toBe(true);
    expect(isEntitled("unlocked")).toBe(true);
  });

  it("walletPayload includes total and passActive", () => {
    expect(walletPayload({ paidCoins: 90, bonusCoins: 0, passExpiresAt: null }, NOW)).toEqual({
      paidCoins: 90,
      bonusCoins: 0,
      passExpiresAt: null,
      total: 90,
      passActive: false,
    });
    expect(walletPayload({ paidCoins: 0, bonusCoins: 5, passExpiresAt: "2027-01-01T00:00:00Z" }, NOW).passActive).toBe(
      true,
    );
  });
});
