import type { LocalDate } from "@focuse/core";
import { activityLogs, trackers } from "@focuse/db";
import { and, asc, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";

export type Tracker = typeof trackers.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;

export async function listTrackers(userId: string, opts: { includeArchived?: boolean } = {}) {
  return db
    .select()
    .from(trackers)
    .where(and(eq(trackers.userId, userId), opts.includeArchived ? undefined : isNull(trackers.archivedAt)))
    .orderBy(asc(trackers.createdAt));
}

export async function getTracker(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(trackers)
    .where(and(eq(trackers.userId, userId), eq(trackers.id, id)));
  return row ?? null;
}

export interface DailyTotal {
  trackerId: string;
  date: LocalDate;
  quantity: number;
}

/** Sum of logged quantity per tracker per local date. */
export async function dailyTotals(userId: string, opts: { trackerId?: string; from?: LocalDate } = {}): Promise<DailyTotal[]> {
  return db
    .select({
      trackerId: activityLogs.trackerId,
      date: activityLogs.logDate,
      quantity: sql<number>`sum(${activityLogs.quantity})`.mapWith(Number),
    })
    .from(activityLogs)
    .where(
      and(
        eq(activityLogs.userId, userId),
        opts.trackerId ? eq(activityLogs.trackerId, opts.trackerId) : undefined,
        opts.from ? gte(activityLogs.logDate, opts.from) : undefined,
      ),
    )
    .groupBy(activityLogs.trackerId, activityLogs.logDate)
    .orderBy(asc(activityLogs.logDate));
}

export async function listLogs(userId: string, trackerId: string, limit = 100) {
  return db
    .select()
    .from(activityLogs)
    .where(and(eq(activityLogs.userId, userId), eq(activityLogs.trackerId, trackerId)))
    .orderBy(desc(activityLogs.logDate), desc(activityLogs.loggedAt))
    .limit(limit);
}

export function groupByTracker(totals: DailyTotal[]): Map<string, DailyTotal[]> {
  const map = new Map<string, DailyTotal[]>();
  for (const t of totals) {
    const list = map.get(t.trackerId);
    if (list) list.push(t);
    else map.set(t.trackerId, [t]);
  }
  return map;
}

export function sumBetween(totals: DailyTotal[] | undefined, from: LocalDate, to: LocalDate): number {
  let sum = 0;
  for (const t of totals ?? []) if (t.date >= from && t.date <= to) sum += t.quantity;
  return Math.round(sum * 100) / 100;
}
