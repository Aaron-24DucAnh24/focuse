"use server";

import { currencyDigits, firstIssue, incomeEntryInput, incomeSourceInput, parseMoney } from "@focuse/core";
import { incomeEntries, incomeSources } from "@focuse/db";
import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

const refresh = () => revalidatePath("/app", "layout");

export async function createSource(form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = incomeSourceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  await db.insert(incomeSources).values({ userId: user.id, ...parsed.data });
  refresh();
  return ok("Source added");
}

export async function updateSource(id: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = incomeSourceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(firstIssue(parsed.error));
  await db
    .update(incomeSources)
    .set(parsed.data)
    .where(and(eq(incomeSources.id, id), eq(incomeSources.userId, user.id)));
  refresh();
  return ok("Source saved");
}

export async function setSourceActive(id: string, isActive: boolean): Promise<ActionResult> {
  const user = await requireUser();
  await db
    .update(incomeSources)
    .set({ isActive })
    .where(and(eq(incomeSources.id, id), eq(incomeSources.userId, user.id)));
  refresh();
  return ok();
}

export async function deleteSource(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const [row] = await db
    .select({ n: count() })
    .from(incomeEntries)
    .where(and(eq(incomeEntries.incomeSourceId, id), eq(incomeEntries.userId, user.id)));
  if (row && row.n > 0)
    return fail(`This source has ${row.n} ${row.n === 1 ? "entry" : "entries"}. Deactivate it instead, or delete its entries first.`);
  await db.delete(incomeSources).where(and(eq(incomeSources.id, id), eq(incomeSources.userId, user.id)));
  refresh();
  return ok();
}

async function parseEntry(userId: string, form: FormData) {
  const parsed = incomeEntryInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { amount, ...rest } = parsed.data;
  const amountMinor = parseMoney(amount, rest.currency);
  if (amountMinor === null) {
    const digits = currencyDigits(rest.currency);
    return {
      error:
        digits === 0
          ? `Enter a positive whole amount for ${rest.currency}`
          : `Enter a positive amount with at most ${digits} decimals, e.g. 1250.${"0".repeat(digits)}`,
    };
  }
  const [source] = await db
    .select({ id: incomeSources.id })
    .from(incomeSources)
    .where(and(eq(incomeSources.id, rest.incomeSourceId), eq(incomeSources.userId, userId)));
  if (!source) return { error: "Choose one of your income sources" };
  return { data: { ...rest, amountMinor } };
}

export async function createEntry(form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const result = await parseEntry(user.id, form);
  if (!result.data) return fail(result.error ?? "Check the form");
  await db.insert(incomeEntries).values({ userId: user.id, ...result.data });
  refresh();
  return ok("Income added");
}

export async function updateEntry(id: string, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const result = await parseEntry(user.id, form);
  if (!result.data) return fail(result.error ?? "Check the form");
  await db
    .update(incomeEntries)
    .set(result.data)
    .where(and(eq(incomeEntries.id, id), eq(incomeEntries.userId, user.id)));
  refresh();
  return ok("Entry saved");
}

export async function deleteEntry(id: string): Promise<ActionResult> {
  const user = await requireUser();
  await db.delete(incomeEntries).where(and(eq(incomeEntries.id, id), eq(incomeEntries.userId, user.id)));
  refresh();
  return ok();
}
