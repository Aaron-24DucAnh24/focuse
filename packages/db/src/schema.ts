import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/* ── Better Auth tables (property names must match Better Auth's field names) ── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ── focuse tables ── */

const id = () => uuid("id").primaryKey().default(sql`uuidv7()`);
const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const trackerCategory = pgEnum("tracker_category", ["learning", "exercise", "other"]);
export const trackerUnit = pgEnum("tracker_unit", ["minutes", "hours", "km", "reps", "pages", "sessions", "count"]);
export const milestoneRule = pgEnum("milestone_rule", [
  "day_count",
  "cumulative",
  "streak",
  "frequency",
  "income_total",
  "manual",
]);
export const milestoneStatus = pgEnum("milestone_status", ["active", "achieved", "archived"]);
export const visibility = pgEnum("visibility", ["private", "unlisted", "public"]);
export const incomeType = pgEnum("income_type", [
  "salary",
  "freelance",
  "business",
  "dividend",
  "interest",
  "rental",
  "side_project",
  "gift",
  "other",
]);
export const amountKind = pgEnum("amount_kind", ["net", "gross"]);

export const userSettings = pgTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  timezone: text("timezone").notNull().default("UTC"),
  baseCurrency: varchar("base_currency", { length: 3 }).notNull().default("USD"),
  weekStartsOn: smallint("week_starts_on").notNull().default(1),
  hideAmounts: boolean("hide_amounts").notNull().default(false),
  ...timestamps,
});

export const trackers = pgTable(
  "trackers",
  {
    id: id(),
    userId: ownerId(),
    name: text("name").notNull(),
    category: trackerCategory("category").notNull(),
    unit: trackerUnit("unit").notNull(),
    dailyTarget: numeric("daily_target", { precision: 12, scale: 2, mode: "number" }),
    defaultQuantity: numeric("default_quantity", { precision: 12, scale: 2, mode: "number" }),
    color: varchar("color", { length: 7 }).notNull().default("#2A56C6"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("trackers_user_idx").on(t.userId)],
);

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: id(),
    userId: ownerId(),
    trackerId: uuid("tracker_id")
      .notNull()
      .references(() => trackers.id, { onDelete: "cascade" }),
    logDate: date("log_date", { mode: "string" }).notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 2, mode: "number" }).notNull(),
    durationMin: integer("duration_min"),
    intensity: smallint("intensity"),
    note: text("note"),
    link: text("link"),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index("activity_logs_user_tracker_date_idx").on(t.userId, t.trackerId, t.logDate)],
);

export const milestones = pgTable(
  "milestones",
  {
    id: id(),
    userId: ownerId(),
    title: text("title").notNull(),
    description: text("description"),
    ruleType: milestoneRule("rule_type").notNull(),
    targetValue: numeric("target_value", { precision: 16, scale: 2, mode: "number" }).notNull().default(1),
    targetUnit: trackerUnit("target_unit"),
    perWeek: smallint("per_week"),
    currency: varchar("currency", { length: 3 }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    deadline: date("deadline", { mode: "string" }),
    status: milestoneStatus("status").notNull().default("active"),
    achievedOn: date("achieved_on", { mode: "string" }),
    evidenceUrl: text("evidence_url"),
    visibility: visibility("visibility").notNull().default("private"),
    ...timestamps,
  },
  (t) => [index("milestones_user_idx").on(t.userId)],
);

export const milestoneTrackers = pgTable(
  "milestone_trackers",
  {
    milestoneId: uuid("milestone_id")
      .notNull()
      .references(() => milestones.id, { onDelete: "cascade" }),
    trackerId: uuid("tracker_id")
      .notNull()
      .references(() => trackers.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.milestoneId, t.trackerId] })],
);

export const incomeSources = pgTable(
  "income_sources",
  {
    id: id(),
    userId: ownerId(),
    name: text("name").notNull(),
    type: incomeType("type").notNull(),
    defaultCurrency: varchar("default_currency", { length: 3 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    note: text("note"),
    ...timestamps,
  },
  (t) => [index("income_sources_user_idx").on(t.userId)],
);

export const milestoneIncomeSources = pgTable(
  "milestone_income_sources",
  {
    milestoneId: uuid("milestone_id")
      .notNull()
      .references(() => milestones.id, { onDelete: "cascade" }),
    incomeSourceId: uuid("income_source_id")
      .notNull()
      .references(() => incomeSources.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.milestoneId, t.incomeSourceId] })],
);

export const incomeEntries = pgTable(
  "income_entries",
  {
    id: id(),
    userId: ownerId(),
    incomeSourceId: uuid("income_source_id")
      .notNull()
      .references(() => incomeSources.id, { onDelete: "restrict" }),
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    receivedOn: date("received_on", { mode: "string" }).notNull(),
    amountKind: amountKind("amount_kind").notNull().default("net"),
    note: text("note"),
    ...timestamps,
  },
  (t) => [index("income_entries_user_date_idx").on(t.userId, t.receivedOn)],
);

export const authSchema = { user, session, account, verification };
