import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { evaluateMilestone, type MilestoneData, type MilestoneDefinition } from "./milestones";

const base: Omit<MilestoneDefinition, "ruleType" | "targetValue"> = {
  startDate: "2026-01-01",
  status: "active",
};
const empty: MilestoneData = { logs: [], income: [] };

function dailyLogs(from: string, days: number, quantity: number, unit: "minutes" | "hours" | "km" = "minutes") {
  return Array.from({ length: days }, (_, i) => ({ date: addDays(from, i), quantity, unit }));
}

describe("evaluateMilestone", () => {
  it("day_count: counts distinct days and the day the target was reached", () => {
    const logs = [...dailyLogs("2026-11-01", 10, 30), { date: "2026-11-05", quantity: 20, unit: "minutes" as const }];
    const p = evaluateMilestone({ ...base, ruleType: "day_count", targetValue: 10 }, { ...empty, logs }, "2026-12-01");
    expect(p.value).toBe(10);
    expect(p.ratio).toBe(1);
    expect(p.reachedOn).toBe("2026-11-10");
  });

  it("day_count: ignores logs before the start date", () => {
    const logs = dailyLogs("2025-12-25", 14, 30);
    const p = evaluateMilestone({ ...base, ruleType: "day_count", targetValue: 150 }, { ...empty, logs }, "2026-01-10");
    expect(p.value).toBe(7);
  });

  it("cumulative: converts minutes to hours and projects from the last 30 days", () => {
    // 90 minutes a day for the last 30 days = 45 h; 1.5 h/day pace
    const logs = dailyLogs(addDays("2026-12-01", -29), 30, 90);
    const p = evaluateMilestone(
      { ...base, ruleType: "cumulative", targetValue: 10_000, targetUnit: "hours" },
      { ...empty, logs },
      "2026-12-01",
    );
    expect(p.value).toBeCloseTo(45);
    expect(p.reachedOn).toBeNull();
    // (10000 - 45) / 1.5 = 6636.67 → 6637 days
    expect(p.projectedOn).toBe(addDays("2026-12-01", 6637));
  });

  it("cumulative: skips trackers whose unit cannot convert", () => {
    const logs = [{ date: "2026-06-01", quantity: 5, unit: "km" as const }];
    const p = evaluateMilestone(
      { ...base, ruleType: "cumulative", targetValue: 10, targetUnit: "hours" },
      { ...empty, logs },
      "2026-12-01",
    );
    expect(p.value).toBe(0);
    expect(p.projectedOn).toBeNull();
  });

  it("streak: uses the longest run and projects from the current one", () => {
    const logs = [...dailyLogs("2026-10-01", 12, 20), ...dailyLogs("2026-11-25", 6, 20)]; // current: 25 Nov – 30 Nov
    const p = evaluateMilestone({ ...base, ruleType: "streak", targetValue: 30 }, { ...empty, logs }, "2026-12-01");
    expect(p.value).toBe(12);
    expect(p.currentStreak).toBe(6);
    // Today not yet logged: today becomes day 7, so day 30 is 23 days from today
    expect(p.projectedOn).toBe(addDays("2026-12-01", 23));
  });

  it("frequency: counts weeks with enough logged days", () => {
    // Mon 2026-11-02 week: 3 days; Mon 2026-11-09 week: 2 days; Mon 2026-11-16 week: 3 days
    const dates = ["2026-11-02", "2026-11-04", "2026-11-06", "2026-11-10", "2026-11-12", "2026-11-16", "2026-11-17", "2026-11-18"];
    const logs = dates.map((date) => ({ date, quantity: 1, unit: "minutes" as const }));
    const p = evaluateMilestone(
      { ...base, ruleType: "frequency", targetValue: 2, perWeek: 3 },
      { ...empty, logs },
      "2026-12-01",
      1,
    );
    expect(p.value).toBe(2);
    expect(p.reachedOn).toBe("2026-11-18");
  });

  it("income_total: sums only the milestone's currency, in major units", () => {
    const income = [
      { date: "2026-03-01", amountMinor: 400_000, currency: "USD" },
      { date: "2026-05-01", amountMinor: 700_000, currency: "USD" },
      { date: "2026-04-01", amountMinor: 50_000_000, currency: "VND" },
    ];
    const p = evaluateMilestone(
      { ...base, ruleType: "income_total", targetValue: 10_000, currency: "USD" },
      { ...empty, income },
      "2026-12-01",
    );
    expect(p.value).toBe(11_000);
    expect(p.reachedOn).toBe("2026-05-01");
  });

  it("manual: done only when marked achieved", () => {
    const active = evaluateMilestone({ ...base, ruleType: "manual", targetValue: 1 }, empty, "2026-12-01");
    expect(active.ratio).toBe(0);
    const done = evaluateMilestone(
      { ...base, ruleType: "manual", targetValue: 1, status: "achieved", achievedOn: "2026-06-15" },
      empty,
      "2026-12-01",
    );
    expect(done.ratio).toBe(1);
    expect(done.reachedOn).toBe("2026-06-15");
  });

  it("reports whether the projection meets the deadline", () => {
    const logs = dailyLogs(addDays("2026-12-01", -29), 30, 60);
    const def = { ...base, ruleType: "day_count" as const, targetValue: 60 };
    expect(evaluateMilestone({ ...def, deadline: "2026-12-31" }, { ...empty, logs }, "2026-12-01").onTrack).toBe(true);
    expect(evaluateMilestone({ ...def, deadline: "2026-12-15" }, { ...empty, logs }, "2026-12-01").onTrack).toBe(false);
  });
});
