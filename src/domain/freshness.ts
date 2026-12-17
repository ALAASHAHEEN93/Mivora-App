/**
 * Re-verify queue (F-PLAT-09): which published listings an admin should check again.
 * A listing needs a look when nobody confirmed it for RECHECK_AFTER_DAYS, or when it
 * expires within EXPIRING_WITHIN_DAYS (so it can be extended or allowed to end on purpose).
 */
export const RECHECK_AFTER_DAYS = 30;
export const EXPIRING_WITHIN_DAYS = 14;
const DAY = 24 * 60 * 60 * 1000;

export type RecheckReason = "stale" | "expiring";

export function recheckReasons(listing: { lastVerifiedAt: Date; expiresAt: Date }, now: Date): RecheckReason[] {
  const reasons: RecheckReason[] = [];
  if (listing.expiresAt <= now) return reasons; // already expired: not public, nothing to check
  if (now.getTime() - listing.lastVerifiedAt.getTime() > RECHECK_AFTER_DAYS * DAY) reasons.push("stale");
  if (listing.expiresAt.getTime() - now.getTime() <= EXPIRING_WITHIN_DAYS * DAY) reasons.push("expiring");
  return reasons;
}

/** Whole days since the listing was last confirmed (0 = today). */
export function daysSince(date: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / DAY));
}
