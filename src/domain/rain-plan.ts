import { encodePlanned, type PlannedItem } from "./calendar";
import { isBookedOut } from "./availability";
import { searchActivities, type ActivityResult } from "./filters";
import { berlinDate } from "./time";
import type { Activity } from "./types";

/** Outdoor (or partly outdoor) activities get a warning on rainy days. */
export function isWeatherExposed(activity: Pick<Activity, "setting">): boolean {
  return activity.setting !== "indoor";
}

/** Planned dates on a rainy day whose activity happens outside. */
export function wetPlans(planned: readonly PlannedItem[], byId: ReadonlyMap<string, Activity>, rainyDays: ReadonlySet<string>): PlannedItem[] {
  return planned.filter((p) => {
    const a = byId.get(p.activityId);
    return a !== undefined && isWeatherExposed(a) && rainyDays.has(berlinDate(new Date(p.startsAt)));
  });
}

/**
 * Indoor ideas for a rainy day: not booked out, not already planned, fitting the age range of
 * the outdoor plan they replace (when given), soonest first.
 */
export function indoorSwaps(
  activities: Activity[],
  day: string,
  now: Date,
  plannedKeys: ReadonlySet<string>,
  replacing?: Pick<Activity, "ageMin" | "ageMax">,
  limit = 2,
): ActivityResult[] {
  return searchActivities(activities, { day, setting: "indoor" }, now)
    .filter((r) => r.activity.setting === "indoor")
    .filter((r) => !replacing || (r.activity.ageMin <= replacing.ageMax && r.activity.ageMax >= replacing.ageMin))
    .map((r) => ({
      ...r,
      sessions: r.sessions.filter((s) => !isBookedOut(s) && !plannedKeys.has(encodePlanned({ activityId: r.activity.id, startsAt: s.startsAt, endsAt: s.endsAt }))),
    }))
    .filter((r) => r.sessions.length > 0)
    .slice(0, limit);
}
