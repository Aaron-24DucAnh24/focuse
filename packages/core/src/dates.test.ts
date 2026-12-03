import { describe, expect, it } from "vitest";
import { addDays, addMonths, diffDays, endOfMonth, isLocalDate, startOfWeek, todayIn } from "./dates";

describe("dates", () => {
  it("validates calendar dates", () => {
    expect(isLocalDate("2026-02-28")).toBe(true);
    expect(isLocalDate("2026-02-29")).toBe(false);
    expect(isLocalDate("2028-02-29")).toBe(true);
    expect(isLocalDate("2026-13-01")).toBe(false);
    expect(isLocalDate("26-1-1")).toBe(false);
  });

  it("adds and diffs days across month, year and DST boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30"); // EU DST change weekend
    expect(diffDays("2027-01-01", "2026-12-25")).toBe(7);
  });

  it("finds the start of the week for Monday and Sunday starts", () => {
    // 2026-12-01 is a Tuesday
    expect(startOfWeek("2026-12-01", 1)).toBe("2026-11-30");
    expect(startOfWeek("2026-12-01", 0)).toBe("2026-11-29");
    expect(startOfWeek("2026-11-30", 1)).toBe("2026-11-30");
  });

  it("handles month helpers", () => {
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("decides today in the user's timezone, not UTC", () => {
    const instant = new Date("2026-12-01T23:30:00Z");
    expect(todayIn("UTC", instant)).toBe("2026-12-01");
    expect(todayIn("Asia/Ho_Chi_Minh", instant)).toBe("2026-12-02"); // UTC+7
    expect(todayIn("America/Toronto", instant)).toBe("2026-12-01"); // UTC-5
    expect(todayIn("Pacific/Auckland", new Date("2026-12-01T10:30:00Z"))).toBe("2026-12-01"); // UTC+13 → 23:30
  });
});
