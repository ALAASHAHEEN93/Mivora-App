import { describe, expect, it } from "vitest";
import { availability, isBookedOut } from "./availability";

describe("availability", () => {
  it("treats status full and 0 places as booked out", () => {
    expect(isBookedOut({ status: "full" })).toBe(true);
    expect(isBookedOut({ status: "scheduled", spotsLeft: 0 })).toBe(true);
    expect(isBookedOut({ status: "scheduled", spotsLeft: 1 })).toBe(false);
    expect(isBookedOut({ status: "scheduled" })).toBe(false);
  });

  it("says 'few' at 5 or fewer places, 'unknown' without a number", () => {
    expect(availability({ status: "scheduled", spotsLeft: 3 })).toEqual({ kind: "few", left: 3 });
    expect(availability({ status: "scheduled", spotsLeft: 5 })).toEqual({ kind: "few", left: 5 });
    expect(availability({ status: "scheduled", spotsLeft: 6 })).toEqual({ kind: "open" });
    expect(availability({ status: "scheduled" })).toEqual({ kind: "unknown" });
    expect(availability({ status: "full", spotsLeft: 4 })).toEqual({ kind: "full" });
  });
});
