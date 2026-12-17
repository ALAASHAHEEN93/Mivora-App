/**
 * Cookieless analytics (F-PLAT-08), see ADR-0006. Only daily totals are stored:
 * (day, kind, key) → count. No IP address, cookie, user id, referrer or user agent.
 * This module decides what a counted "hit" may contain.
 */
export const HIT_KINDS = ["view", "lang", "booking"] as const;
export type HitKind = (typeof HIT_KINDS)[number];

export interface Hit {
  kind: HitKind;
  key: string;
}

/** How long daily totals are kept. */
export const RETENTION_DAYS = 400;

const LOCALE = /^[a-z]{2}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{0,99}$/;
/** Paths we never count (private areas). */
const PRIVATE = ["/admin", "/profil", "/anmelden"];

/**
 * Turns a browser path like "/de/aktivitaet/kinderyoga?x=1" into hits:
 * a page view without the locale ("/aktivitaet/kinderyoga") plus the UI language.
 * Anything unexpected (odd characters, ids, very long paths, private areas) is dropped.
 */
export function hitsForPath(path: string, locales: readonly string[]): Hit[] {
  if (typeof path !== "string" || path.length > 160) return [];
  const clean = path.split(/[?#]/)[0]!;
  const parts = clean.split("/").filter(Boolean);
  const locale = parts[0];
  if (!locale || !LOCALE.test(locale) || !locales.includes(locale)) return [];
  const rest = parts.slice(1);
  if (rest.length > 4 || !rest.every((p) => SLUG.test(p))) return [];
  const page = "/" + rest.join("/");
  if (PRIVATE.some((p) => page === p || page.startsWith(p + "/"))) return [];
  return [
    { kind: "view", key: page },
    { kind: "lang", key: locale },
  ];
}

/** A click on a provider's booking link, keyed by the listing slug. */
export function bookingHit(slug: unknown): Hit[] {
  return typeof slug === "string" && SLUG.test(slug) ? [{ kind: "booking", key: slug }] : [];
}

/** Crawlers and link previews are not families. */
export function isBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|axios|node-fetch/i.test(userAgent);
}

/** The browser asked not to be tracked (Global Privacy Control or Do Not Track). */
export function optedOut(headers: { get(name: string): string | null }): boolean {
  return headers.get("sec-gpc") === "1" || headers.get("dnt") === "1";
}

export interface DailyRow {
  day: string;
  kind: string;
  key: string;
  count: number;
}

/** Totals per key for one kind, biggest first. */
export function topKeys(rows: readonly DailyRow[], kind: HitKind, limit = 10): { key: string; count: number }[] {
  const sums = new Map<string, number>();
  for (const r of rows) if (r.kind === kind) sums.set(r.key, (sums.get(r.key) ?? 0) + r.count);
  return [...sums.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/** Page views per day for the given days (missing days count 0). */
export function viewsPerDay(rows: readonly DailyRow[], days: readonly string[]): { day: string; count: number }[] {
  const sums = new Map<string, number>();
  for (const r of rows) if (r.kind === "view") sums.set(r.day, (sums.get(r.day) ?? 0) + r.count);
  return days.map((day) => ({ day, count: sums.get(day) ?? 0 }));
}
