import { decodePlanned, encodePlanned, type PlannedItem } from "./calendar";
import { CATEGORY_SLUGS, type Activity, type CategorySlug } from "./types";

/**
 * Sticker album: after a planned date is over, the child taps "We were there!" and gets a
 * sticker for each category of that activity. Stickers are only the planned keys the family
 * confirmed, kept on the device; the album is computed from them. Nothing goes to the server.
 */

/** How far back the album asks "Were you there?" (older dates are just dropped from the question). */
export const ASK_DAYS = 30;

/** Total stickers needed for each milestone badge. */
export const MILESTONES = [
  { id: "first", at: 1 },
  { id: "explorer", at: 5 },
  { id: "allRounder", at: 5, categories: 3 },
  { id: "superstar", at: 15 },
] as const;
export type MilestoneId = (typeof MILESTONES)[number]["id"];

export interface Album {
  /** Stickers per category (an activity with two categories gives two). */
  counts: Record<CategorySlug, number>;
  /** Confirmed visits counted (not stickers). */
  visits: number;
  /** Categories with at least one sticker. */
  categories: number;
  milestones: { id: MilestoneId; reached: boolean; at: number }[];
}

/** Past planned dates that are not in the album yet (newest first), within ASK_DAYS. */
export function datesToConfirm(planned: readonly string[], stuck: readonly string[], now: Date): PlannedItem[] {
  const done = new Set(stuck);
  const since = now.getTime() - ASK_DAYS * 24 * 60 * 60 * 1000;
  return planned
    .filter((k) => !done.has(k))
    .map(decodePlanned)
    .filter((p): p is PlannedItem => p !== null && Date.parse(p.endsAt) <= now.getTime() && Date.parse(p.endsAt) >= since)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}

/**
 * The album from the confirmed keys. With `childId`, only visits of that child count (a visit
 * nobody was assigned to counts for every child). Unknown activities (listing gone) are skipped.
 */
export function buildAlbum(
  stuck: readonly string[],
  byId: ReadonlyMap<string, Pick<Activity, "categories">>,
  childrenOf: (key: string) => readonly string[] = () => [],
  childId?: string,
): Album {
  const counts = Object.fromEntries(CATEGORY_SLUGS.map((c) => [c, 0])) as Record<CategorySlug, number>;
  let visits = 0;
  for (const key of new Set(stuck)) {
    const p = decodePlanned(key);
    const a = p && byId.get(p.activityId);
    if (!p || !a) continue;
    if (childId) {
      const who = childrenOf(encodePlanned(p));
      if (who.length > 0 && !who.includes(childId)) continue;
    }
    visits++;
    for (const c of a.categories) counts[c]++;
  }
  const total = Object.values(counts).reduce((s, n) => s + n, 0);
  const categories = CATEGORY_SLUGS.filter((c) => counts[c] > 0).length;
  const milestones = MILESTONES.map((m) => ({
    id: m.id,
    at: m.at,
    reached: total >= m.at && ("categories" in m ? categories >= m.categories : true),
  }));
  return { counts, visits, categories, milestones };
}
