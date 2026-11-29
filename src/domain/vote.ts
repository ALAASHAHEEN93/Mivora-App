/**
 * Family vote (Familienrat): each child secretly picks one of 2–3 options on the passed-around
 * phone. Only held in memory on the device for the length of the vote; nothing is stored.
 */
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 3;
export const MIN_VOTERS = 1;
export const MAX_VOTERS = 6;

export interface Tally {
  /** Votes per option, in option order. */
  counts: number[];
  /** Index(es) with the most votes; more than one = a tie. Empty when nobody voted. */
  winners: number[];
}

export function tally(votes: readonly number[], options: number): Tally {
  const counts = Array.from({ length: options }, () => 0);
  for (const v of votes) if (Number.isInteger(v) && v >= 0 && v < options) counts[v]!++;
  const top = Math.max(0, ...counts);
  const winners = top === 0 ? [] : counts.flatMap((c, i) => (c === top ? [i] : []));
  return { counts, winners };
}
