"use server";

import { firstIssue, settingsInput } from "@focuse/core";
import { user, userSettings } from "@focuse/db";
import { eq, not } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export async function updateSettings(form: FormData): Promise<ActionResult> {
  const current = await requireUser();
  const parsed = settingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  const { name, ...settings } = parsed.data;
  await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, current.id));
  await db
    .insert(userSettings)
    .values({ userId: current.id, ...settings })
    .onConflictDoUpdate({ target: userSettings.userId, set: settings });
  revalidatePath("/app", "layout");
  return ok("Settings saved");
}

export async function toggleHideAmounts() {
  const current = await requireUser();
  await db
    .update(userSettings)
    .set({ hideAmounts: not(userSettings.hideAmounts) })
    .where(eq(userSettings.userId, current.id));
  revalidatePath("/app", "layout");
}
