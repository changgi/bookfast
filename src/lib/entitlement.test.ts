import { describe, expect, it } from "vitest";
import { accessFromWallet, bookLockState, isBookEntitled } from "@/lib/entitlement";

describe("entitlement", () => {
  const locked = { id: "b-1", free: false };
  const free = { id: "b-2", free: true };

  it("free books are always entitled", () => {
    expect(isBookEntitled(free, { passActive: false, unlocked: [] })).toBe(true);
    expect(bookLockState(free, { passActive: false, unlocked: [] })).toBe("free");
  });

  it("pass or a previous unlock grants access", () => {
    expect(isBookEntitled(locked, { passActive: false, unlocked: [] })).toBe(false);
    expect(bookLockState(locked, { passActive: false, unlocked: [] })).toBe("locked");
    expect(bookLockState(locked, { passActive: true, unlocked: [] })).toBe("pass");
    expect(bookLockState(locked, { passActive: false, unlocked: ["b-1"] })).toBe("unlocked");
    expect(isBookEntitled(locked, { passActive: false, unlocked: ["b-1"] })).toBe(true);
    expect(isBookEntitled(locked, { passActive: true, unlocked: [] })).toBe(true);
  });

  it("unlocked list grants only the listed book", () => {
    expect(isBookEntitled(locked, { passActive: false, unlocked: ["b-9"] })).toBe(false);
    expect(bookLockState(locked, { passActive: false, unlocked: ["b-9"] })).toBe("locked");
  });

  it("accessFromWallet turns an ISO expiry into passActive", () => {
    const now = Date.parse("2026-12-26T12:00:00Z");
    expect(accessFromWallet({ passExpiresAt: "2026-12-27T00:00:00Z" }, ["b-1"], now)).toEqual({
      passActive: true,
      unlocked: ["b-1"],
    });
    expect(accessFromWallet({ passExpiresAt: "2026-12-25T00:00:00Z" }, [], now).passActive).toBe(false);
    expect(accessFromWallet(null, []).passActive).toBe(false);
  });
});
