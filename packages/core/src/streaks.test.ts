import { describe, expect, it } from "vitest";
import { computeStreaks } from "./streaks";

describe("computeStreaks", () => {
  const today = "2026-12-01";

  it("is zero with no logs", () => {
    expect(computeStreaks([], today)).toEqual({ current: 0, longest: 0, lastDate: null });
  });

  it("counts a run ending today", () => {
    const s = computeStreaks(["2026-11-29", "2026-11-30", "2026-12-01"], today);
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
  });

  it("keeps the streak alive when only yesterday is logged", () => {
    expect(computeStreaks(["2026-11-29", "2026-11-30"], today).current).toBe(2);
  });

  it("breaks the streak after a missed day", () => {
    expect(computeStreaks(["2026-11-28", "2026-11-29"], today).current).toBe(0);
  });

  it("tracks the longest run separately and ignores duplicates and future dates", () => {
    const s = computeStreaks(
      ["2026-10-01", "2026-10-02", "2026-10-02", "2026-10-03", "2026-10-04", "2026-12-01", "2026-12-05"],
      today,
    );
    expect(s.longest).toBe(4);
    expect(s.current).toBe(1);
    expect(s.lastDate).toBe("2026-12-01");
  });

  it("counts across a year boundary", () => {
    expect(computeStreaks(["2026-12-30", "2026-12-31", "2027-01-01"], "2027-01-01").current).toBe(3);
  });
});
