import { evaluateMilestone, type LocalDate, type MilestoneProgress, type Unit } from "@focuse/core";
import { incomeEntries, incomeSources, milestoneIncomeSources, milestones, milestoneTrackers, trackers } from "@focuse/db";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { dailyTotals } from "../tracking/queries";

export type Milestone = typeof milestones.$inferSelect;

export interface MilestoneView {
  milestone: Milestone;
  progress: MilestoneProgress;
  trackers: Array<{ id: string; name: string; unit: Unit; color: string }>;
  sources: Array<{ id: string; name: string }>;
}

/**
 * Loads every milestone with its computed progress. Active milestones whose
 * target has been reached are marked achieved (with the date they got there).
 */
export async function loadMilestones(userId: string, today: LocalDate, weekStartsOn: number): Promise<MilestoneView[]> {
  const rows = await db.select().from(milestones).where(eq(milestones.userId, userId)).orderBy(asc(milestones.createdAt));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [trackerLinks, sourceLinks, userTrackers, userSources, totals, income] = await Promise.all([
    db.select().from(milestoneTrackers).where(inArray(milestoneTrackers.milestoneId, ids)),
    db.select().from(milestoneIncomeSources).where(inArray(milestoneIncomeSources.milestoneId, ids)),
    db
      .select({ id: trackers.id, name: trackers.name, unit: trackers.unit, color: trackers.color })
      .from(trackers)
      .where(eq(trackers.userId, userId)),
    db.select({ id: incomeSources.id, name: incomeSources.name }).from(incomeSources).where(eq(incomeSources.userId, userId)),
    dailyTotals(userId),
    db
      .select({
        sourceId: incomeEntries.incomeSourceId,
        date: incomeEntries.receivedOn,
        amountMinor: incomeEntries.amountMinor,
        currency: incomeEntries.currency,
      })
      .from(incomeEntries)
      .where(eq(incomeEntries.userId, userId)),
  ]);

  const trackerById = new Map(userTrackers.map((t) => [t.id, t]));
  const sourceById = new Map(userSources.map((s) => [s.id, s]));

  const views: MilestoneView[] = [];
  for (const m of rows) {
    const linkedTrackers = trackerLinks
      .filter((l) => l.milestoneId === m.id)
      .map((l) => trackerById.get(l.trackerId))
      .filter((t) => t !== undefined);
    const linkedSources = sourceLinks
      .filter((l) => l.milestoneId === m.id)
      .map((l) => sourceById.get(l.incomeSourceId))
      .filter((s) => s !== undefined);
    const trackerIds = new Set(linkedTrackers.map((t) => t.id));
    const sourceIds = new Set(linkedSources.map((s) => s.id));

    const progress = evaluateMilestone(
      { ...m, targetUnit: m.targetUnit, achievedOn: m.achievedOn },
      {
        logs: totals
          .filter((t) => trackerIds.has(t.trackerId))
          .map((t) => ({ date: t.date, quantity: t.quantity, unit: trackerById.get(t.trackerId)!.unit })),
        income: income.filter((e) => sourceIds.has(e.sourceId)),
      },
      today,
      weekStartsOn,
    );

    let milestone = m;
    if (m.status === "active" && m.ruleType !== "manual" && progress.reachedOn) {
      await db
        .update(milestones)
        .set({ status: "achieved", achievedOn: progress.reachedOn })
        .where(and(eq(milestones.id, m.id), eq(milestones.userId, userId)));
      milestone = { ...m, status: "achieved", achievedOn: progress.reachedOn };
    }
    views.push({ milestone, progress, trackers: linkedTrackers, sources: linkedSources });
  }
  return views;
}
