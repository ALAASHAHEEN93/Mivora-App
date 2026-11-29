import { encodePlanned, type PlannedItem } from "./calendar";
import { searchActivities, type ActivityResult } from "./filters";
import { isBookedOut } from "./availability";
import { possibleAges, rankForFamily } from "./suggestions";
import { addDays, berlinDate, weekday } from "./time";
import type { Activity } from "./types";

/**
 * Holiday planner (Ferienplaner): for working parents, which school-break weekdays are not
 * yet covered for each child, and which holiday offers could fill the gaps. Pure functions:
 * the plan is computed on the device from the family calendar; nothing new is stored.
 */

/** Longest window the planner shows (six weeks, like the NRW summer break). */
export const MAX_PLAN_DAYS = 42;

export interface PlanChild {
  id: string;
  birthYear: number;
  interests: readonly string[];
}

export interface ChildDay {
  childId: string;
  /** Planned time on that day in minutes (overlaps counted once). */
  minutes: number;
  items: PlannedItem[];
  covered: boolean;
}

export interface PlanDay {
  date: string;
  children: ChildDay[];
  /** Offers on that day for the children with a gap (best fit first). Empty when all are covered. */
  ideas: ActivityResult[];
}

/** Monday–Friday dates from `from` to `to` (inclusive), at most MAX_PLAN_DAYS calendar days. */
export function planWeekdays(from: string, to: string): string[] {
  const out: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return out;
  for (let d = from, i = 0; d <= to && i < MAX_PLAN_DAYS; d = addDays(d, 1), i++) {
    const wd = weekday(d);
    if (wd !== 0 && wd !== 6) out.push(d);
  }
  return out;
}

/** Minutes covered by the items (intervals merged, so two overlapping dates don't count twice). */
export function coveredMinutes(items: readonly PlannedItem[]): number {
  const spans = items.map((i) => [Date.parse(i.startsAt), Date.parse(i.endsAt)] as const).sort((a, b) => a[0] - b[0]);
  let total = 0;
  let end = -Infinity;
  for (const [s, e] of spans) {
    if (e <= end) continue;
    total += e - Math.max(s, end);
    end = e;
  }
  return Math.round(total / 60000);
}

const durationMin = (r: ActivityResult) => (Date.parse(r.sessions[0]!.endsAt) - Date.parse(r.sessions[0]!.startsAt)) / 60000;

export function holidayPlan(input: {
  from: string;
  to: string;
  planned: readonly PlannedItem[];
  /** Child ids assigned to a planned key. Unassigned dates count for every child. */
  childrenOf: (key: string) => readonly string[];
  children: readonly PlanChild[];
  activities: Activity[];
  now: Date;
  /** Care needed per day, in minutes. */
  needMinutes: number;
  ideasPerDay?: number;
}): PlanDay[] {
  const { planned, childrenOf, activities, now, needMinutes } = input;
  // Without child profiles, plan for "the family" as one.
  const kids: PlanChild[] = input.children.length ? [...input.children] : [{ id: "all", birthYear: 0, interests: [] }];
  const plannedKeys = new Set(planned.map(encodePlanned));

  return planWeekdays(input.from, input.to).map((date) => {
    const today = planned.filter((p) => berlinDate(new Date(p.startsAt)) === date);
    const children = kids.map((k): ChildDay => {
      const items = today.filter((p) => {
        const who = childrenOf(encodePlanned(p));
        return k.id === "all" || who.length === 0 || who.includes(k.id);
      });
      const minutes = coveredMinutes(items);
      return { childId: k.id, minutes, items, covered: minutes >= needMinutes };
    });

    const gaps = kids.filter((k) => !children.find((c) => c.childId === k.id)!.covered);
    if (gaps.length === 0 || date < berlinDate(now)) return { date, children, ideas: [] };

    const realGaps = gaps.filter((k) => k.id !== "all");
    const offers = searchActivities(activities, { day: date }, now)
      .map((r) => ({
        ...r,
        sessions: r.sessions.filter(
          (s) => !isBookedOut(s) && !plannedKeys.has(encodePlanned({ activityId: r.activity.id, startsAt: s.startsAt, endsAt: s.endsAt })),
        ),
      }))
      .filter((r) => r.sessions.length > 0)
      .filter(
        (r) =>
          realGaps.length === 0 ||
          realGaps.some((k) => {
            const [low, high] = possibleAges(k.birthYear, now);
            return r.activity.ageMin <= high && r.activity.ageMax >= low;
          }),
      );
    // Holiday camps first (they cover a whole day), then longer offers, then the best family fit.
    const ranked = rankForFamily(offers, realGaps, now);
    const order = new Map(ranked.map((r, i) => [r, i]));
    const ideas = [...ranked]
      .sort(
        (a, b) =>
          Number(b.activity.categories.includes("holidayCamp")) - Number(a.activity.categories.includes("holidayCamp")) ||
          durationMin(b) - durationMin(a) ||
          order.get(a)! - order.get(b)!,
      )
      .slice(0, input.ideasPerDay ?? 3);
    return { date, children, ideas };
  });
}

/** Days covered for one child, e.g. for "3 of 10 days covered". */
export function coverageCount(days: readonly PlanDay[], childId: string): { covered: number; total: number } {
  const total = days.length;
  const covered = days.filter((d) => d.children.find((c) => c.childId === childId)?.covered).length;
  return { covered, total };
}
