import { describe, expect, it } from "vitest";
import { daysSince, recheckReasons } from "./freshness";

const now = new Date("2026-12-17T10:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);
const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000);

describe("recheckReasons", () => {
  it("is empty for a fresh listing that runs for a while", () => {
    expect(recheckReasons({ lastVerifiedAt: daysAgo(3), expiresAt: inDays(60) }, now)).toEqual([]);
  });

  it("flags listings nobody confirmed for more than 30 days", () => {
    expect(recheckReasons({ lastVerifiedAt: daysAgo(31), expiresAt: inDays(60) }, now)).toEqual(["stale"]);
    expect(recheckReasons({ lastVerifiedAt: daysAgo(30), expiresAt: inDays(60) }, now)).toEqual([]);
  });

  it("flags listings that expire within 14 days", () => {
    expect(recheckReasons({ lastVerifiedAt: daysAgo(1), expiresAt: inDays(14) }, now)).toEqual(["expiring"]);
    expect(recheckReasons({ lastVerifiedAt: daysAgo(40), expiresAt: inDays(2) }, now)).toEqual(["stale", "expiring"]);
  });

  it("ignores listings that already expired (they are not public)", () => {
    expect(recheckReasons({ lastVerifiedAt: daysAgo(90), expiresAt: daysAgo(1) }, now)).toEqual([]);
  });
});

describe("daysSince", () => {
  it("counts whole days and never goes negative", () => {
    expect(daysSince(daysAgo(10.5), now)).toBe(10);
    expect(daysSince(inDays(1), now)).toBe(0);
  });
});
