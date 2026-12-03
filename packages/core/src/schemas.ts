import { z } from "zod";
import { AMOUNT_KINDS, INCOME_TYPES, MILESTONE_RULES, TRACKER_CATEGORIES } from "./constants";
import { isLocalDate, isValidTimeZone } from "./dates";
import { isValidCurrency } from "./money";
import { UNITS } from "./units";

/** Empty form fields arrive as "" — treat them as absent. */
const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const optionalText = (max: number) =>
  z.preprocess(blankToUndefined, z.string().trim().max(max).optional()).transform((v) => v ?? null);

const optionalPositive = z
  .preprocess(blankToUndefined, z.coerce.number().positive().max(1_000_000).optional())
  .transform((v) => v ?? null);

const optionalUrl = z
  .preprocess(blankToUndefined, z.url({ protocol: /^https?$/, message: "Enter a full link starting with http:// or https://" }).max(2000).optional())
  .transform((v) => v ?? null);

export const localDateSchema = z.string().refine(isLocalDate, "Enter a valid date");
const optionalDate = z.preprocess(blankToUndefined, localDateSchema.optional()).transform((v) => v ?? null);

export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine(isValidCurrency, "Choose a valid currency code");

export const trackerInput = z.object({
  name: z.string().trim().min(1, "Give the tracker a name").max(60),
  category: z.enum(TRACKER_CATEGORIES),
  unit: z.enum(UNITS),
  dailyTarget: optionalPositive,
  defaultQuantity: optionalPositive,
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a colour"),
});
export type TrackerInput = z.infer<typeof trackerInput>;

export const activityLogInput = z.object({
  logDate: localDateSchema,
  quantity: z.coerce.number({ message: "Enter a number" }).positive("Enter an amount above zero").max(100_000),
  durationMin: z
    .preprocess(blankToUndefined, z.coerce.number().int().positive().max(1440).optional())
    .transform((v) => v ?? null),
  intensity: z
    .preprocess(blankToUndefined, z.coerce.number().int().min(1).max(5).optional())
    .transform((v) => v ?? null),
  note: optionalText(1000),
  link: optionalUrl,
});
export type ActivityLogInput = z.infer<typeof activityLogInput>;

export const milestoneInput = z
  .object({
    title: z.string().trim().min(1, "Give the milestone a title").max(120),
    description: optionalText(1000),
    ruleType: z.enum(MILESTONE_RULES),
    targetValue: z.preprocess(blankToUndefined, z.coerce.number().positive().max(1e12).optional()),
    targetUnit: z.preprocess(blankToUndefined, z.enum(UNITS).optional()),
    perWeek: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(7).optional()),
    currency: z.preprocess(blankToUndefined, currencySchema.optional()),
    startDate: localDateSchema,
    deadline: optionalDate,
    trackerIds: z.array(z.uuid()).default([]),
    incomeSourceIds: z.array(z.uuid()).default([]),
    achievedOn: optionalDate,
    evidenceUrl: optionalUrl,
  })
  .superRefine((m, ctx) => {
    const needsTarget = m.ruleType !== "manual";
    if (needsTarget && m.targetValue === undefined)
      ctx.addIssue({ code: "custom", path: ["targetValue"], message: "Enter a target" });
    if (["day_count", "cumulative", "streak", "frequency"].includes(m.ruleType) && m.trackerIds.length === 0)
      ctx.addIssue({ code: "custom", path: ["trackerIds"], message: "Pick at least one tracker" });
    if (m.ruleType === "cumulative" && !m.targetUnit)
      ctx.addIssue({ code: "custom", path: ["targetUnit"], message: "Choose the unit for the target" });
    if (m.ruleType === "frequency" && !m.perWeek)
      ctx.addIssue({ code: "custom", path: ["perWeek"], message: "Enter how many days a week" });
    if (m.ruleType === "income_total") {
      if (!m.currency) ctx.addIssue({ code: "custom", path: ["currency"], message: "Choose a currency" });
      if (m.incomeSourceIds.length === 0)
        ctx.addIssue({ code: "custom", path: ["incomeSourceIds"], message: "Pick at least one income source" });
    }
    if (m.deadline && m.deadline < m.startDate)
      ctx.addIssue({ code: "custom", path: ["deadline"], message: "The deadline is before the start date" });
  });
export type MilestoneInput = z.infer<typeof milestoneInput>;

export const incomeSourceInput = z.object({
  name: z.string().trim().min(1, "Give the source a name").max(80),
  type: z.enum(INCOME_TYPES),
  defaultCurrency: currencySchema,
  note: optionalText(1000),
});
export type IncomeSourceInput = z.infer<typeof incomeSourceInput>;

export const incomeEntryInput = z.object({
  incomeSourceId: z.uuid({ message: "Choose a source" }),
  amount: z.string().trim().min(1, "Enter an amount"),
  currency: currencySchema,
  receivedOn: localDateSchema,
  amountKind: z.enum(AMOUNT_KINDS),
  note: optionalText(1000),
});
export type IncomeEntryInput = z.infer<typeof incomeEntryInput>;

export const settingsInput = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  timezone: z.string().refine(isValidTimeZone, "Choose a valid timezone"),
  baseCurrency: currencySchema,
  weekStartsOn: z.coerce.number().int().min(0).max(6),
});
export type SettingsInput = z.infer<typeof settingsInput>;

/** First human-readable message from a Zod error. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again";
}
