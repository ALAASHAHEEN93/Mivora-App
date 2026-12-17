import { describe, expect, it } from "vitest";
import { districtFromSlug, districtSlug, nextOccasion, OCCASION_IDS, OCCASION_SLUGS, occasionFromSlug, upcomingOccasions } from "./landing";

describe("districtSlug", () => {
  it.each([
    ["Ehrenfeld", "ehrenfeld"],
    ["Mülheim", "muelheim"],
    ["Köln-Deutz", "koeln-deutz"],
    ["Neustadt-Süd", "neustadt-sued"],
    ["Rodenkirchen ", "rodenkirchen"],
    ["Groß St. Martin", "gross-st-martin"],
  ])("%s → %s", (name, slug) => expect(districtSlug(name)).toBe(slug));

  it("finds the district back from its slug", () => {
    expect(districtFromSlug("muelheim", ["Kalk", "Mülheim"])).toBe("Mülheim");
    expect(districtFromSlug("nirgendwo", ["Kalk"])).toBeNull();
  });
});

describe("occasion slugs", () => {
  it("are unique and round-trip", () => {
    const slugs = OCCASION_IDS.map((id) => OCCASION_SLUGS[id]);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const id of OCCASION_IDS) expect(occasionFromSlug(OCCASION_SLUGS[id])).toBe(id);
    expect(occasionFromSlug("fasching")).toBeNull();
  });
});

describe("nextOccasion", () => {
  it("returns a running occasion until its last day", () => {
    expect(nextOccasion("christmasBreak", "2026-12-30")).toMatchObject({ from: "2026-12-23", to: "2027-01-06" });
    expect(nextOccasion("christmasBreak", "2027-01-06")).toMatchObject({ from: "2026-12-23" });
  });

  it("moves on to the next occurrence after it ended", () => {
    expect(nextOccasion("christmasBreak", "2027-01-07")).toMatchObject({ from: "2027-12-24" });
    expect(nextOccasion("stMartin", "2026-11-12")).toMatchObject({ from: "2027-11-05" });
  });

  it("is null when the official dates are not known yet", () => {
    expect(nextOccasion("summerBreak", "2028-09-01")).toBeNull();
  });
});

describe("upcomingOccasions", () => {
  it("lists every known occasion, soonest first", () => {
    const list = upcomingOccasions("2026-12-17");
    expect(list[0]).toMatchObject({ id: "christmas", from: "2026-12-18" });
    expect(list.map((o) => o.from)).toEqual([...list.map((o) => o.from)].sort());
    expect(list).toHaveLength(OCCASION_IDS.length);
  });
});
