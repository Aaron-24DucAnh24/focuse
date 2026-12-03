import type { MilestoneRule, MilestoneStatus } from "./constants";
import { addDays, startOfWeek, type LocalDate } from "./dates";
import { currencyDigits } from "./money";
import { computeStreaks, uniqueSortedDates } from "./streaks";
import { convertQuantity, type Unit } from "./units";

export interface MilestoneDefinition {
  ruleType: MilestoneRule;
  targetValue: number;
  targetUnit?: Unit | null;
  perWeek?: number | null;
  currency?: string | null;
  startDate: LocalDate;
  deadline?: LocalDate | null;
  status: MilestoneStatus;
  achievedOn?: LocalDate | null;
}

export interface MilestoneData {
  /** Daily totals from the milestone's linked trackers. */
  logs: ReadonlyArray<{ date: LocalDate; quantity: number; unit: Unit }>;
  /** Entries from the milestone's linked income sources. */
  income: ReadonlyArray<{ date: LocalDate; amountMinor: number; currency: string }>;
}

export interface MilestoneProgress {
  value: number;
  target: number;
  /** 0…1 */
  ratio: number;
  /** First date the target was reached, if it has been. */
  reachedOn: LocalDate | null;
  /** Expected completion date from the last 30 days' pace; null if no recent progress. */
  projectedOn: LocalDate | null;
  /** Whether the projection lands on or before the deadline; null without deadline or projection. */
  onTrack: boolean | null;
  /** For streak milestones: the streak running right now. */
  currentStreak?: number;
}

interface Evaluation {
  value: number;
  reachedOn: LocalDate | null;
}

/** Walks events in date order and records the first date the running value reached the target. */
function accumulate(points: Array<[LocalDate, number]>, target: number): Evaluation {
  points.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  let value = 0;
  let reachedOn: LocalDate | null = null;
  for (const [date, delta] of points) {
    value += delta;
    if (reachedOn === null && target > 0 && value >= target) reachedOn = date;
  }
  return { value, reachedOn };
}

function evaluate(def: MilestoneDefinition, data: MilestoneData, upTo: LocalDate, weekStartsOn: number): Evaluation {
  const inRange = (d: LocalDate) => d >= def.startDate && d <= upTo;
  const logs = data.logs.filter((l) => l.quantity > 0 && inRange(l.date));
  const target = def.targetValue;

  switch (def.ruleType) {
    case "day_count": {
      const dates = uniqueSortedDates(logs.map((l) => l.date));
      return accumulate(dates.map((d) => [d, 1]), target);
    }
    case "cumulative": {
      const unit = def.targetUnit;
      if (!unit) return { value: 0, reachedOn: null };
      const points: Array<[LocalDate, number]> = [];
      for (const l of logs) {
        const q = convertQuantity(l.quantity, l.unit, unit);
        if (q !== null) points.push([l.date, q]);
      }
      return accumulate(points, target);
    }
    case "streak": {
      const dates = uniqueSortedDates(logs.map((l) => l.date));
      let longest = 0;
      let run = 0;
      let prev: LocalDate | null = null;
      let reachedOn: LocalDate | null = null;
      for (const d of dates) {
        run = prev !== null && addDays(prev, 1) === d ? run + 1 : 1;
        longest = Math.max(longest, run);
        if (reachedOn === null && run >= target) reachedOn = d;
        prev = d;
      }
      return { value: longest, reachedOn };
    }
    case "frequency": {
      const perWeek = Math.max(1, def.perWeek ?? 1);
      const dates = uniqueSortedDates(logs.map((l) => l.date));
      const daysInWeek = new Map<LocalDate, number>();
      const points: Array<[LocalDate, number]> = [];
      for (const d of dates) {
        const week = startOfWeek(d, weekStartsOn);
        const n = (daysInWeek.get(week) ?? 0) + 1;
        daysInWeek.set(week, n);
        if (n === perWeek) points.push([d, 1]); // the week qualifies on this day
      }
      return accumulate(points, target);
    }
    case "income_total": {
      const currency = def.currency;
      if (!currency) return { value: 0, reachedOn: null };
      const scale = 10 ** currencyDigits(currency);
      const points: Array<[LocalDate, number]> = data.income
        .filter((e) => e.currency === currency && inRange(e.date))
        .map((e) => [e.date, e.amountMinor]);
      const result = accumulate(points, Math.round(target * scale));
      return { value: result.value / scale, reachedOn: result.reachedOn };
    }
    case "manual":
      return def.status === "achieved"
        ? { value: 1, reachedOn: def.achievedOn ?? null }
        : { value: 0, reachedOn: null };
  }
}

export function evaluateMilestone(
  def: MilestoneDefinition,
  data: MilestoneData,
  today: LocalDate,
  weekStartsOn = 1,
): MilestoneProgress {
  const target = def.ruleType === "manual" ? 1 : def.targetValue;
  const now = evaluate(def, data, today, weekStartsOn);
  const ratio = target > 0 ? Math.min(1, now.value / target) : 0;
  const result: MilestoneProgress = {
    value: now.value,
    target,
    ratio,
    reachedOn: now.reachedOn,
    projectedOn: null,
    onTrack: null,
  };

  if (now.reachedOn !== null || def.ruleType === "manual" || def.status !== "active") return result;

  if (def.ruleType === "streak") {
    const dates = data.logs.filter((l) => l.quantity > 0 && l.date >= def.startDate).map((l) => l.date);
    const current = computeStreaks(dates, today).current;
    result.currentStreak = current;
    if (current > 0) {
      // If today is not logged yet the streak ends yesterday; each further day adds one.
      const loggedToday = dates.includes(today);
      const remaining = target - current;
      result.projectedOn = addDays(today, loggedToday ? remaining : remaining - 1);
    }
  } else {
    const windowStart = addDays(today, -30);
    const before = evaluate(def, data, windowStart, weekStartsOn);
    const ratePerDay = (now.value - before.value) / 30;
    if (ratePerDay > 0) {
      result.projectedOn = addDays(today, Math.ceil((target - now.value) / ratePerDay));
    }
  }

  if (def.deadline && result.projectedOn) result.onTrack = result.projectedOn <= def.deadline;
  return result;
}
