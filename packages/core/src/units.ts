export const UNITS = ["minutes", "hours", "km", "reps", "pages", "sessions", "count"] as const;
export type Unit = (typeof UNITS)[number];

const MINUTES_PER: Partial<Record<Unit, number>> = { minutes: 1, hours: 60 };

export const UNIT_LABELS: Record<Unit, { short: string; long: string }> = {
  minutes: { short: "min", long: "Minutes" },
  hours: { short: "h", long: "Hours" },
  km: { short: "km", long: "Kilometres" },
  reps: { short: "reps", long: "Repetitions" },
  pages: { short: "pages", long: "Pages" },
  sessions: { short: "sessions", long: "Sessions" },
  count: { short: "×", long: "Count" },
};

export function isTimeUnit(unit: Unit): boolean {
  return unit in MINUTES_PER;
}

export function canConvert(from: Unit, to: Unit): boolean {
  return from === to || (isTimeUnit(from) && isTimeUnit(to));
}

/** Converts a quantity between compatible units; null when they are incompatible. */
export function convertQuantity(quantity: number, from: Unit, to: Unit): number | null {
  if (from === to) return quantity;
  const a = MINUTES_PER[from];
  const b = MINUTES_PER[to];
  if (a === undefined || b === undefined) return null;
  return (quantity * a) / b;
}

export function formatQuantity(quantity: number, unit: Unit, locale = "en-GB"): string {
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(quantity);
  return `${n} ${UNIT_LABELS[unit].short}`;
}
