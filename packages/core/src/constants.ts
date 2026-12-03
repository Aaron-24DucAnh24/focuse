export const TRACKER_CATEGORIES = ["learning", "exercise", "other"] as const;
export type TrackerCategory = (typeof TRACKER_CATEGORIES)[number];

export const MILESTONE_RULES = [
  "day_count",
  "cumulative",
  "streak",
  "frequency",
  "income_total",
  "manual",
] as const;
export type MilestoneRule = (typeof MILESTONE_RULES)[number];

export const MILESTONE_RULE_LABELS: Record<MilestoneRule, string> = {
  day_count: "Day count",
  cumulative: "Cumulative total",
  streak: "Streak",
  frequency: "Weekly frequency",
  income_total: "Income total",
  manual: "Manual",
};

export const MILESTONE_STATUSES = ["active", "achieved", "archived"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const INCOME_TYPES = [
  "salary",
  "freelance",
  "business",
  "dividend",
  "interest",
  "rental",
  "side_project",
  "gift",
  "other",
] as const;
export type IncomeType = (typeof INCOME_TYPES)[number];

export const INCOME_TYPE_LABELS: Record<IncomeType, string> = {
  salary: "Salary",
  freelance: "Freelance",
  business: "Business",
  dividend: "Dividend",
  interest: "Interest",
  rental: "Rental",
  side_project: "Side project",
  gift: "Gift",
  other: "Other",
};

export const AMOUNT_KINDS = ["net", "gross"] as const;
export type AmountKind = (typeof AMOUNT_KINDS)[number];

export const TRACKER_COLORS = [
  "#2A56C6",
  "#0B7F62",
  "#B85C00",
  "#6A4BC4",
  "#B0365A",
  "#0A7894",
  "#4B5565",
] as const;
