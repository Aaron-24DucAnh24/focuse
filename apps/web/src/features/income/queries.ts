import type { LocalDate } from "@focuse/core";
import { incomeEntries, incomeSources } from "@focuse/db";
import { and, asc, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";

export type IncomeSource = typeof incomeSources.$inferSelect;

export async function listSources(userId: string, opts: { activeOnly?: boolean } = {}) {
  return db
    .select()
    .from(incomeSources)
    .where(and(eq(incomeSources.userId, userId), opts.activeOnly ? eq(incomeSources.isActive, true) : undefined))
    .orderBy(desc(incomeSources.isActive), asc(incomeSources.name));
}

export async function entryCountsBySource(userId: string): Promise<Map<string, number>> {
  const rows = await db
    .select({ sourceId: incomeEntries.incomeSourceId, n: count() })
    .from(incomeEntries)
    .where(eq(incomeEntries.userId, userId))
    .groupBy(incomeEntries.incomeSourceId);
  return new Map(rows.map((r) => [r.sourceId, r.n]));
}

export async function entriesBetween(userId: string, from: LocalDate, to: LocalDate) {
  return db
    .select({
      id: incomeEntries.id,
      amountMinor: incomeEntries.amountMinor,
      currency: incomeEntries.currency,
      receivedOn: incomeEntries.receivedOn,
      amountKind: incomeEntries.amountKind,
      note: incomeEntries.note,
      sourceId: incomeSources.id,
      sourceName: incomeSources.name,
      sourceType: incomeSources.type,
    })
    .from(incomeEntries)
    .innerJoin(incomeSources, eq(incomeEntries.incomeSourceId, incomeSources.id))
    .where(and(eq(incomeEntries.userId, userId), gte(incomeEntries.receivedOn, from), lte(incomeEntries.receivedOn, to)))
    .orderBy(desc(incomeEntries.receivedOn), desc(incomeEntries.createdAt));
}

export type IncomeEntryRow = Awaited<ReturnType<typeof entriesBetween>>[number];

/** Totals per calendar month ("YYYY-MM") and currency. */
export async function monthlyTotals(userId: string, from: LocalDate, to: LocalDate) {
  const month = sql<string>`to_char(${incomeEntries.receivedOn}, 'YYYY-MM')`;
  return db
    .select({
      month,
      currency: incomeEntries.currency,
      total: sql<number>`sum(${incomeEntries.amountMinor})`.mapWith(Number),
    })
    .from(incomeEntries)
    .where(and(eq(incomeEntries.userId, userId), gte(incomeEntries.receivedOn, from), lte(incomeEntries.receivedOn, to)))
    .groupBy(month, incomeEntries.currency);
}
