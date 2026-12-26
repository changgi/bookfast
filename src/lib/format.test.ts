import { describe, expect, it } from "vitest";
import { formatBytes, formatKrw, formatKstDate, formatPages, formatUsd, isPassActive } from "@/lib/format";

describe("format", () => {
  it("formats KRW and USD prices", () => {
    expect(formatKrw(4900)).toBe("₩4,900");
    expect(formatKrw(49900)).toBe("₩49,900");
    expect(formatUsd(4.99)).toBe("$4.99");
    expect(formatUsd(49.99)).toBe("$49.99");
  });

  it("isPassActive compares the ISO expiry to now", () => {
    const now = Date.parse("2026-12-26T12:00:00Z");
    expect(isPassActive("2026-12-27T00:00:00Z", now)).toBe(true);
    expect(isPassActive("2026-12-25T00:00:00Z", now)).toBe(false);
    expect(isPassActive(null, now)).toBe(false);
    expect(isPassActive("not-a-date", now)).toBe(false);
  });

  it("formats KST dates", () => {
    expect(formatKstDate("2026-12-26T14:30:00Z")).toBe("2026.12.26");
    expect(formatKstDate("2026-12-26T14:30:00Z")).not.toBe("2026.12.27");
    expect(formatKstDate(null)).toBe("");
  });

  it("formats byte sizes and page counts", () => {
    expect(formatBytes(289_600)).toBe("283 KB");
    expect(formatBytes(2_307_453)).toBe("2.2 MB");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatPages(94)).toBe("94쪽");
  });
});
