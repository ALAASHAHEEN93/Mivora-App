import { describe, expect, it } from "vitest";
import { buildAlbum, datesToConfirm } from "./stickers";
import type { Activity } from "./types";

const NOW = new Date("2026-11-29T12:00:00Z");
const key = (id: string, day: string) => `${id}|${day}T10:00:00+01:00|${day}T11:00:00+01:00`;
const byId = new Map<string, Pick<Activity, "categories">>([
  ["swim", { categories: ["sports"] }],
  ["circus", { categories: ["sports", "theatre"] }],
  ["clay", { categories: ["arts"] }],
]);

describe("datesToConfirm", () => {
  it("asks only about finished dates of the last 30 days that aren't stuck yet, newest first", () => {
    const planned = [key("swim", "2026-11-28"), key("clay", "2026-11-20"), key("swim", "2026-12-05"), key("clay", "2026-09-01"), "junk"];
    const res = datesToConfirm(planned, [key("clay", "2026-11-20")], NOW);
    expect(res.map((p) => p.activityId)).toEqual(["swim"]);
    expect(datesToConfirm(planned, [], NOW).map((p) => p.startsAt.slice(0, 10))).toEqual(["2026-11-28", "2026-11-20"]);
  });
});

describe("buildAlbum", () => {
  it("counts a sticker per category and the milestones", () => {
    const album = buildAlbum([key("swim", "2026-11-01"), key("circus", "2026-11-02"), key("swim", "2026-11-01")], byId);
    expect(album.visits).toBe(2);
    expect(album.counts.sports).toBe(2);
    expect(album.counts.theatre).toBe(1);
    expect(album.categories).toBe(2);
    expect(album.milestones.find((m) => m.id === "first")!.reached).toBe(true);
    expect(album.milestones.find((m) => m.id === "explorer")!.reached).toBe(false);
  });

  it("all-rounder needs 3 different categories", () => {
    const five = ["01", "02", "03", "04", "05"].map((d) => key("swim", `2026-11-${d}`));
    expect(buildAlbum(five, byId).milestones.find((m) => m.id === "allRounder")!.reached).toBe(false);
    const mixed = [...five.slice(0, 3), key("circus", "2026-11-06"), key("clay", "2026-11-07")];
    expect(buildAlbum(mixed, byId).milestones.find((m) => m.id === "allRounder")!.reached).toBe(true);
  });

  it("per child: own and unassigned visits count; gone listings are skipped", () => {
    const a = key("swim", "2026-11-01");
    const b = key("clay", "2026-11-02");
    const c = key("gone", "2026-11-03");
    const who = (k: string) => (k === a ? ["k1"] : []);
    expect(buildAlbum([a, b, c], byId, who, "k1").visits).toBe(2);
    expect(buildAlbum([a, b, c], byId, who, "k2").visits).toBe(1);
  });
});
