import { describe, expect, it } from "vitest";
import { buildDemoActivities } from "@/data/demo-activities";
import { indoorSwaps, isWeatherExposed, wetPlans } from "./rain-plan";
import { upcomingSessions } from "./filters";
import { berlinDate } from "./time";

const NOW = new Date("2026-11-18T11:00:00Z");
const activities = buildDemoActivities(NOW);
const byId = new Map(activities.map((a) => [a.id, a]));

describe("rain plan", () => {
  const outdoor = activities.find((a) => a.setting === "outdoor" && upcomingSessions(a, NOW).length > 0)!;
  const s = upcomingSessions(outdoor, NOW)[0]!;
  const day = berlinDate(new Date(s.startsAt));
  const item = { activityId: outdoor.id, startsAt: s.startsAt, endsAt: s.endsAt };

  it("warns only for outdoor plans on rainy days", () => {
    expect(isWeatherExposed({ setting: "both" })).toBe(true);
    expect(isWeatherExposed({ setting: "indoor" })).toBe(false);
    expect(wetPlans([item], byId, new Set([day]))).toEqual([item]);
    expect(wetPlans([item], byId, new Set(["1999-01-01"]))).toEqual([]);
  });

  it("suggests indoor offers on that day that fit the same ages", () => {
    const swaps = indoorSwaps(activities, day, NOW, new Set(), outdoor);
    for (const r of swaps) {
      expect(r.activity.setting).toBe("indoor");
      expect(r.activity.ageMin).toBeLessThanOrEqual(outdoor.ageMax);
      expect(r.activity.ageMax).toBeGreaterThanOrEqual(outdoor.ageMin);
      for (const x of r.sessions) expect(berlinDate(new Date(x.startsAt))).toBe(day);
    }
    expect(swaps.length).toBeLessThanOrEqual(2);
  });
});
