"use server";

import { activityLogInput, firstIssue, todayIn, trackerInput } from "@focuse/core";
import { activityLogs, trackers } from "@focuse/db";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, ok, type ActionResult } from "@/lib/action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getSettings } from "../settings/queries";

const refresh = () => revalidatePath("/app", "layout");

async function ownedTracker(userId: string, trackerId: string) {
  const [row] = await db
    .select({ id: trackers.id })
    .from(trackers)
    .where(and(eq(trackers.id, trackerId), eq(trackers.userId, userId)));
  return row ?? null;
}

export async function createTracker(form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = trackerInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  await db.insert(trackers).values({ userId: user.id, ...parsed.data });
  refresh();
  return ok("Tracker created");
}

export async function updateTracker(id: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = trackerInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  await db
    .update(trackers)
    .set(parsed.data)
    .where(and(eq(trackers.id, id), eq(trackers.userId, user.id)));
  refresh();
  return ok("Tracker saved");
}

export async function setTrackerArchived(id: string, archived: boolean): Promise<ActionResult> {
  const user = await requireUser();
  await db
    .update(trackers)
    .set({ archivedAt: archived ? new Date() : null })
    .where(and(eq(trackers.id, id), eq(trackers.userId, user.id)));
  refresh();
  return ok();
}

export async function deleteTracker(id: string): Promise<ActionResult> {
  const user = await requireUser();
  await db.delete(trackers).where(and(eq(trackers.id, id), eq(trackers.userId, user.id)));
  refresh();
  redirect("/app/tracking");
}

const quickLogInput = z.object({
  quantity: z.coerce.number({ message: "Enter a number" }).positive("Enter an amount above zero").max(100_000),
});

/** Logs an amount for today (in the user's timezone). */
export async function quickLog(trackerId: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = quickLogInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  if (!(await ownedTracker(user.id, trackerId))) return fail("That tracker no longer exists");
  const settings = await getSettings(user.id);
  await db.insert(activityLogs).values({
    userId: user.id,
    trackerId,
    logDate: todayIn(settings.timezone),
    quantity: parsed.data.quantity,
  });
  refresh();
  return ok("Logged");
}

async function validateLog(userId: string, form: FormData) {
  const parsed = activityLogInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) } as const;
  const settings = await getSettings(userId);
  if (parsed.data.logDate > todayIn(settings.timezone)) return { error: "You can’t log a day that hasn’t happened yet" } as const;
  return { data: parsed.data } as const;
}

export async function addLog(trackerId: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  if (!(await ownedTracker(user.id, trackerId))) return fail("That tracker no longer exists");
  const result = await validateLog(user.id, form);
  if ("error" in result) return fail(result.error ?? "Check the form");
  await db.insert(activityLogs).values({ userId: user.id, trackerId, ...result.data });
  refresh();
  return ok("Log saved");
}

export async function updateLog(logId: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const result = await validateLog(user.id, form);
  if ("error" in result) return fail(result.error ?? "Check the form");
  await db
    .update(activityLogs)
    .set(result.data)
    .where(and(eq(activityLogs.id, logId), eq(activityLogs.userId, user.id)));
  refresh();
  return ok("Log saved");
}

export async function deleteLog(logId: string): Promise<ActionResult> {
  const user = await requireUser();
  await db.delete(activityLogs).where(and(eq(activityLogs.id, logId), eq(activityLogs.userId, user.id)));
  refresh();
  return ok();
}
