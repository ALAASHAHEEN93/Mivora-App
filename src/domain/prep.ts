import type { PrepPhraseId } from "@/content/prep-phrases";
import type { Activity, CategorySlug } from "./types";

/**
 * "Bereit fürs erste Mal": a short picture story of what will happen at a first visit, plus
 * German phrases to listen to. Built from the listing's own facts (category, venue, what to
 * bring, sensory-friendly); never invents details the listing doesn't state.
 */

export type StoryStep =
  | { key: "arrive"; values: { venue: string; district: string } }
  | { key: "hello"; values: Record<string, never> }
  | { key: "doing"; category: CategorySlug }
  | { key: "bring"; items: string[] }
  | { key: "quiet"; values: Record<string, never> }
  | { key: "toilet"; values: Record<string, never> }
  | { key: "end"; values: Record<string, never> };

/** Main category for the story: the first one listed, except holiday camps first (whole day). */
export function storyCategory(activity: Pick<Activity, "categories">): CategorySlug {
  return activity.categories.includes("holidayCamp") ? "holidayCamp" : (activity.categories[0] ?? "arts");
}

export function prepStory(activity: Pick<Activity, "categories" | "venue" | "bring" | "accessibility">): StoryStep[] {
  const steps: StoryStep[] = [
    { key: "arrive", values: { venue: activity.venue.name, district: activity.venue.district } },
    { key: "hello", values: {} },
    { key: "doing", category: storyCategory(activity) },
  ];
  if (activity.bring.length > 0) steps.push({ key: "bring", items: [...activity.bring] });
  if (activity.accessibility.includes("sensoryFriendly")) steps.push({ key: "quiet", values: {} });
  steps.push({ key: "toilet", values: {} }, { key: "end", values: {} });
  return steps;
}

const BASIC: PrepPhraseId[] = ["hello", "new", "toilet", "help", "notUnderstood", "slowly", "drink", "hurt"];
const EXTRA: Partial<Record<CategorySlug, PrepPhraseId[]>> = {
  sports: ["pause", "turn"],
  dance: ["pause", "turn"],
  outdoors: ["cold", "pause"],
  museum: ["look"],
  stem: ["turn", "look"],
  arts: ["turn"],
  theatre: ["turn"],
  music: ["turn"],
  holidayCamp: ["mama", "pause"],
  baby: [],
};

/** Phrases for this activity: everyday ones, then a few that fit it (swimming adds "I can't swim yet"). */
export function prepPhrases(activity: Pick<Activity, "categories" | "bring">): PrepPhraseId[] {
  const out = new Set<PrepPhraseId>(BASIC);
  for (const c of activity.categories) for (const p of EXTRA[c] ?? []) out.add(p);
  // Swimming is a sport with swimwear to bring.
  if (activity.bring.includes("swimwear")) {
    out.add("cantSwim");
    out.add("cold");
  }
  out.add("bye");
  return [...out];
}
