import { describe, expect, it } from "vitest";
import { buildDemoActivities } from "@/data/demo-activities";
import { encodePlanned } from "./calendar";
import { coverageCount, coveredMinutes, holidayPlan, MAX_PLAN_DAYS, planWeekdays } from "./holiday-plan";
import { addDays, berlinDate } from "./time";

const NOW = new Date("2026-11-18T11:00:00Z"); // Wednesday
const activities = buildDemoActivities(NOW);

describe("planWeekdays", () => {
  it("lists Monday to Friday only", () => {
    expect(planWeekdays("2026-12-21", "2026-12-27")).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]);
  });
  it("ignores bad or reversed ranges and caps the length", () => {
    expect(planWeekdays("2026-12-27", "2026-12-21")).toEqual([]);
    expect(planWeekdays("junk", "2026-12-21")).toEqual([]);
    expect(planWeekdays("2026-01-01", "2026-12-31").length).toBeLessThanOrEqual(MAX_PLAN_DAYS);
  });
});

describe("coveredMinutes", () => {
  it("counts overlapping dates once", () => {
    const a = { activityId: "x", startsAt: "2026-12-21T09:00:00+01:00", endsAt: "2026-12-21T12:00:00+01:00" };
    const b = { activityId: "y", startsAt: "2026-12-21T11:00:00+01:00", endsAt: "2026-12-21T14:00:00+01:00" };
    const c = { activityId: "z", startsAt: "2026-12-21T15:00:00+01:00", endsAt: "2026-12-21T16:00:00+01:00" };
    expect(coveredMinutes([a, b, c])).toBe(6 * 60);
  });
});

describe("holidayPlan", () => {
  // The demo holiday camp (a11) runs Monday–Friday 09:00–15:00 about three weeks ahead.
  const camp = activities.find((a) => a.id === "a11")!;
  const first = camp.sessions[0]!;
  const monday = berlinDate(new Date(first.startsAt));
  const friday = addDays(monday, 4);
  const kids = [
    { id: "k1", birthYear: 2018, interests: ["sports"] },
    { id: "k2", birthYear: 2023, interests: [] },
  ];

  it("marks a day covered for the child who goes, and a gap for the other", () => {
    const item = { activityId: camp.id, startsAt: first.startsAt, endsAt: first.endsAt };
    const days = holidayPlan({
      from: monday,
      to: friday,
      planned: [item],
      childrenOf: (k) => (k === encodePlanned(item) ? ["k1"] : []),
      children: kids,
      activities,
      now: NOW,
      needMinutes: 4 * 60,
    });
    expect(days).toHaveLength(5);
    const mon = days[0]!;
    expect(mon.children.find((c) => c.childId === "k1")).toMatchObject({ covered: true, minutes: 360 });
    expect(mon.children.find((c) => c.childId === "k2")!.covered).toBe(false);
    expect(coverageCount(days, "k1")).toEqual({ covered: 1, total: 5 });
  });

  it("an unassigned date covers every child", () => {
    const item = { activityId: camp.id, startsAt: first.startsAt, endsAt: first.endsAt };
    const days = holidayPlan({ from: monday, to: monday, planned: [item], childrenOf: () => [], children: kids, activities, now: NOW, needMinutes: 240 });
    expect(days[0]!.children.every((c) => c.covered)).toBe(true);
    expect(days[0]!.ideas).toEqual([]);
  });

  it("suggests holiday camps first for gaps, never booked-out or already planned dates", () => {
    const days = holidayPlan({ from: monday, to: friday, planned: [], childrenOf: () => [], children: [kids[0]!], activities, now: NOW, needMinutes: 240 });
    const ideas = days[0]!.ideas;
    expect(ideas.length).toBeGreaterThan(0);
    expect(ideas[0]!.activity.categories).toContain("holidayCamp");
    for (const d of days) for (const r of d.ideas) for (const s of r.sessions) expect(s.status).not.toBe("full");
  });

  it("only suggests offers that fit a child with a gap", () => {
    const baby = { id: "b", birthYear: 2026, interests: [] };
    const days = holidayPlan({ from: monday, to: friday, planned: [], childrenOf: () => [], children: [baby], activities, now: NOW, needMinutes: 240 });
    for (const d of days) for (const r of d.ideas) expect(r.activity.ageMin).toBeLessThanOrEqual(1);
  });

  it("without child profiles plans for the family as one", () => {
    const days = holidayPlan({ from: monday, to: monday, planned: [], childrenOf: () => [], children: [], activities, now: NOW, needMinutes: 240 });
    expect(days[0]!.children.map((c) => c.childId)).toEqual(["all"]);
  });
});
