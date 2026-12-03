import { todayIn } from "@focuse/core";
import { userSettings } from "@focuse/db";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const getSettings = cache(async (userId: string) => {
  const existing = await db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) });
  if (existing) return existing;
  await db.insert(userSettings).values({ userId }).onConflictDoNothing();
  const created = await db.query.userSettings.findFirst({ where: eq(userSettings.userId, userId) });
  if (!created) throw new Error("Could not create user settings");
  return created;
});

export type Settings = Awaited<ReturnType<typeof getSettings>>;

/** The signed-in user, their settings and today's date in their timezone. */
export const getContext = cache(async () => {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  return { user, settings, today: todayIn(settings.timezone) };
});
