import { addDays, diffDays, type LocalDate } from "./dates";

export interface Streaks {
  /** Consecutive days ending today, or yesterday if today has no log yet. */
  current: number;
  longest: number;
  lastDate: LocalDate | null;
}

export function uniqueSortedDates(dates: Iterable<LocalDate>, upTo?: LocalDate): LocalDate[] {
  const set = new Set<LocalDate>();
  for (const d of dates) if (upTo === undefined || d <= upTo) set.add(d);
  return [...set].sort();
}

export function computeStreaks(dates: Iterable<LocalDate>, today: LocalDate): Streaks {
  const sorted = uniqueSortedDates(dates, today);
  if (sorted.length === 0) return { current: 0, longest: 0, lastDate: null };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = diffDays(sorted[i]!, sorted[i - 1]!) === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const set = new Set(sorted);
  let cursor: LocalDate | null = set.has(today) ? today : set.has(addDays(today, -1)) ? addDays(today, -1) : null;
  let current = 0;
  while (cursor && set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  return { current, longest, lastDate: sorted.at(-1) ?? null };
}
