"use server";

import { canConvert, firstIssue, isLocalDate, milestoneInput, todayIn, UNIT_LABELS } from "@focuse/core";
import { incomeSources, milestoneIncomeSources, milestones, milestoneTrackers, trackers } from "@focuse/db";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, formToObject, ok, type ActionResult } from "@/lib/action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getSettings } from "../settings/queries";

const refresh = () => revalidatePath("/app", "layout");

export async function createMilestone(form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = milestoneInput.safeParse(formToObject(form, ["trackerIds", "incomeSourceIds"]));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const input = parsed.data;
  const usesTrackers = ["day_count", "cumulative", "streak", "frequency"].includes(input.ruleType);
  const usesIncome = input.ruleType === "income_total";
  const trackerIds = usesTrackers ? input.trackerIds : [];
  const sourceIds = usesIncome ? input.incomeSourceIds : [];

  if (trackerIds.length) {
    const owned = await db
      .select({ id: trackers.id, name: trackers.name, unit: trackers.unit })
      .from(trackers)
      .where(and(eq(trackers.userId, user.id), inArray(trackers.id, trackerIds)));
    if (owned.length !== trackerIds.length) return fail("One of the chosen trackers no longer exists");
    if (input.ruleType === "cumulative" && input.targetUnit) {
      const bad = owned.find((t) => !canConvert(t.unit, input.targetUnit!));
      if (bad)
        return fail(
          `“${bad.name}” is counted in ${UNIT_LABELS[bad.unit].long.toLowerCase()}, which can’t add up to ${UNIT_LABELS[input.targetUnit].long.toLowerCase()}`,
        );
    }
  }
  if (sourceIds.length) {
    const owned = await db
      .select({ id: incomeSources.id })
      .from(incomeSources)
      .where(and(eq(incomeSources.userId, user.id), inArray(incomeSources.id, sourceIds)));
    if (owned.length !== sourceIds.length) return fail("One of the chosen income sources no longer exists");
  }

  const manualDone = input.ruleType === "manual" && input.achievedOn;
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(milestones)
      .values({
        userId: user.id,
        title: input.title,
        description: input.description,
        ruleType: input.ruleType,
        targetValue: input.ruleType === "manual" ? 1 : input.targetValue!,
        targetUnit: input.ruleType === "cumulative" ? input.targetUnit : null,
        perWeek: input.ruleType === "frequency" ? input.perWeek : null,
        currency: usesIncome ? input.currency : null,
        startDate: input.startDate,
        deadline: input.deadline,
        status: manualDone ? "achieved" : "active",
        achievedOn: manualDone ? input.achievedOn : null,
        evidenceUrl: input.evidenceUrl,
      })
      .returning({ id: milestones.id });
    if (!created) throw new Error("Milestone insert returned nothing");
    if (trackerIds.length)
      await tx.insert(milestoneTrackers).values(trackerIds.map((trackerId) => ({ milestoneId: created.id, trackerId })));
    if (sourceIds.length)
      await tx
        .insert(milestoneIncomeSources)
        .values(sourceIds.map((incomeSourceId) => ({ milestoneId: created.id, incomeSourceId })));
  });
  refresh();
  redirect("/app/milestones");
}

const achievedInput = z.object({
  achievedOn: z.string().refine(isLocalDate, "Enter a valid date"),
  evidenceUrl: z.preprocess((v) => (v === "" ? undefined : v), z.url({ protocol: /^https?$/ }).optional()),
});

export async function markAchieved(id: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = achievedInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const settings = await getSettings(user.id);
  if (parsed.data.achievedOn > todayIn(settings.timezone)) return fail("The date can’t be in the future");
  await db
    .update(milestones)
    .set({ status: "achieved", achievedOn: parsed.data.achievedOn, evidenceUrl: parsed.data.evidenceUrl ?? null })
    .where(and(eq(milestones.id, id), eq(milestones.userId, user.id), eq(milestones.ruleType, "manual")));
  refresh();
  return ok("Marked as achieved");
}

export async function setMilestoneStatus(id: string, status: "active" | "archived"): Promise<ActionResult> {
  const user = await requireUser();
  await db
    .update(milestones)
    .set(status === "active" ? { status, achievedOn: null } : { status })
    .where(and(eq(milestones.id, id), eq(milestones.userId, user.id)));
  refresh();
  return ok();
}

export async function deleteMilestone(id: string): Promise<ActionResult> {
  const user = await requireUser();
  await db.delete(milestones).where(and(eq(milestones.id, id), eq(milestones.userId, user.id)));
  refresh();
  return ok();
}
