import { describe, expect, it } from "vitest";
import { prepPhrases, prepStory, storyCategory } from "./prep";

const base = {
  categories: ["sports" as const],
  venue: { name: "Hallenbad Beispiel", street: "", postalCode: "", city: "Köln", district: "Porz", lat: 0, lng: 0 },
  bring: [] as ("swimwear" | "towel")[],
  accessibility: [] as "sensoryFriendly"[],
};

describe("first-time prep", () => {
  it("tells arrive, hello, what we do, toilet, end, using the listing's venue", () => {
    const steps = prepStory(base);
    expect(steps.map((s) => s.key)).toEqual(["arrive", "hello", "doing", "toilet", "end"]);
    expect(steps[0]).toEqual({ key: "arrive", values: { venue: "Hallenbad Beispiel", district: "Porz" } });
  });

  it("adds what to bring and a quiet-room step only when the listing says so", () => {
    const steps = prepStory({ ...base, bring: ["swimwear", "towel"], accessibility: ["sensoryFriendly"] });
    expect(steps.map((s) => s.key)).toEqual(["arrive", "hello", "doing", "bring", "quiet", "toilet", "end"]);
  });

  it("holiday camps tell the camp story", () => {
    expect(storyCategory({ categories: ["sports", "holidayCamp"] })).toBe("holidayCamp");
  });

  it("swimming adds 'I can't swim yet'; every set starts with hello and ends with bye", () => {
    const swim = prepPhrases({ categories: ["sports"], bring: ["swimwear"] });
    expect(swim).toContain("cantSwim");
    expect(swim[0]).toBe("hello");
    expect(swim.at(-1)).toBe("bye");
    expect(prepPhrases({ categories: ["museum"], bring: [] })).not.toContain("cantSwim");
  });
});
