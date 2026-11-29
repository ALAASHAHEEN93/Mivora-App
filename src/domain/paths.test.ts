import { describe, expect, it } from "vitest";
import { pathKey, pathProgress } from "./paths";

describe("progress paths", () => {
  it("lists reached steps in order and the next one, per child", () => {
    const keys = [pathKey("k1", "swimming", "seepferdchen"), pathKey("k1", "swimming", "water"), pathKey("k2", "swimming", "gold")];
    expect(pathProgress(keys, "k1", "swimming")).toEqual({ reached: ["water", "seepferdchen"], next: "bronze", done: false });
    expect(pathProgress(keys, "k1", "music")).toEqual({ reached: [], next: "firstSong", done: false });
  });
  it("is done when every step is ticked", () => {
    const keys = ["firstSong", "playForFamily", "firstConcert"].map((s) => pathKey("all", "music", s));
    expect(pathProgress(keys, "all", "music").done).toBe(true);
  });
});
