import { describe, expect, it } from "vitest";
import { bookingHit, hitsForPath, isBot, optedOut, topKeys, viewsPerDay } from "./analytics";

const locales = ["de", "en", "ar"];

describe("hitsForPath", () => {
  it("counts the page without locale, query or hash, plus the language", () => {
    expect(hitsForPath("/de/aktivitaet/kinderyoga?termin=2026#x", locales)).toEqual([
      { kind: "view", key: "/aktivitaet/kinderyoga" },
      { kind: "lang", key: "de" },
    ]);
    expect(hitsForPath("/ar", locales)).toEqual([
      { kind: "view", key: "/" },
      { kind: "lang", key: "ar" },
    ]);
  });

  it("never counts private areas", () => {
    expect(hitsForPath("/de/admin", locales)).toEqual([]);
    expect(hitsForPath("/de/admin/bearbeiten/abc", locales)).toEqual([]);
    expect(hitsForPath("/en/profil", locales)).toEqual([]);
    expect(hitsForPath("/de/anmelden", locales)).toEqual([]);
  });

  it("drops anything unexpected", () => {
    expect(hitsForPath("/xx/entdecken", locales)).toEqual([]);
    expect(hitsForPath("/de/Some Email@x.de", locales)).toEqual([]);
    expect(hitsForPath("/de/a/b/c/d/e", locales)).toEqual([]);
    expect(hitsForPath("/de/" + "a".repeat(200), locales)).toEqual([]);
    expect(hitsForPath(42 as unknown as string, locales)).toEqual([]);
  });
});

describe("bookingHit", () => {
  it("accepts a slug only", () => {
    expect(bookingHit("kinderyoga")).toEqual([{ kind: "booking", key: "kinderyoga" }]);
    expect(bookingHit("https://evil.example")).toEqual([]);
    expect(bookingHit(undefined)).toEqual([]);
  });
});

describe("isBot / optedOut", () => {
  it("skips crawlers and missing user agents", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(false);
  });

  it("respects Global Privacy Control and Do Not Track", () => {
    const h = (o: Record<string, string>) => ({ get: (n: string) => o[n] ?? null });
    expect(optedOut(h({ "sec-gpc": "1" }))).toBe(true);
    expect(optedOut(h({ dnt: "1" }))).toBe(true);
    expect(optedOut(h({}))).toBe(false);
  });
});

describe("report helpers", () => {
  const rows = [
    { day: "2026-12-16", kind: "view", key: "/", count: 5 },
    { day: "2026-12-17", kind: "view", key: "/", count: 3 },
    { day: "2026-12-17", kind: "view", key: "/entdecken", count: 4 },
    { day: "2026-12-17", kind: "booking", key: "kinderyoga", count: 2 },
  ];

  it("sums per key, biggest first", () => {
    expect(topKeys(rows, "view")).toEqual([
      { key: "/", count: 8 },
      { key: "/entdecken", count: 4 },
    ]);
    expect(topKeys(rows, "booking")).toEqual([{ key: "kinderyoga", count: 2 }]);
  });

  it("fills missing days with 0", () => {
    expect(viewsPerDay(rows, ["2026-12-15", "2026-12-16", "2026-12-17"])).toEqual([
      { day: "2026-12-15", count: 0 },
      { day: "2026-12-16", count: 5 },
      { day: "2026-12-17", count: 7 },
    ]);
  });
});
