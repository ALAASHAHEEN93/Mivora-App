import type { AgeSpan } from "@/domain/filters";
import { possibleAges } from "@/domain/suggestions";
import type { HomeChild } from "./home-children";

/** Each child as an age span: exact for welcome-screen ages, "5 or 6" for a birth year. */
export function childSpans(children: readonly HomeChild[], now: Date): AgeSpan[] {
  return children.map((c) => (c.byAge ? ([now.getUTCFullYear() - c.birthYear, now.getUTCFullYear() - c.birthYear] as const) : possibleAges(c.birthYear, now)));
}
