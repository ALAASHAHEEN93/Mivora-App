import { describe, expect, it } from "vitest";
import { tally } from "./vote";

describe("family vote", () => {
  it("counts votes and finds the winner", () => {
    expect(tally([0, 2, 2], 3)).toEqual({ counts: [1, 0, 2], winners: [2] });
  });
  it("reports ties and ignores invalid votes", () => {
    expect(tally([0, 1, 5, -1], 3)).toEqual({ counts: [1, 1, 0], winners: [0, 1] });
  });
  it("no votes, no winner", () => {
    expect(tally([], 2)).toEqual({ counts: [0, 0], winners: [] });
  });
});
