import type { Session } from "./types";

/** At or below this many places we say "only n places left". */
export const FEW_SPOTS = 5;

export type Availability = { kind: "full" } | { kind: "few"; left: number } | { kind: "open" } | { kind: "unknown" };

/** Booked out: marked full by the provider, or 0 places left. */
export function isBookedOut(session: Pick<Session, "status" | "spotsLeft">): boolean {
  return session.status === "full" || session.spotsLeft === 0;
}

/** What to tell parents about free places for one date. */
export function availability(session: Pick<Session, "status" | "spotsLeft">): Availability {
  if (isBookedOut(session)) return { kind: "full" };
  if (session.spotsLeft === undefined) return { kind: "unknown" };
  return session.spotsLeft <= FEW_SPOTS ? { kind: "few", left: session.spotsLeft } : { kind: "open" };
}
