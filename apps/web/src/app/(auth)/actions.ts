"use server";

import { isValidTimeZone } from "@focuse/core";
import { userSettings } from "@focuse/db";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action";
import { auth, signupAllowed } from "@/lib/auth";
import { db } from "@/lib/db";

const credentials = z.object({
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters for the password").max(128),
});

export async function signUp(form: FormData): Promise<ActionResult> {
  if (!signupAllowed()) return fail("Sign-up is closed on this installation.");
  const parsed = credentials
    .extend({ name: z.string().trim().min(1, "Enter your name").max(80), timezone: z.string().optional() })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form");
  const { name, email, password, timezone } = parsed.data;

  try {
    const result = await auth.api.signUpEmail({ body: { name, email, password }, headers: await headers() });
    await db
      .insert(userSettings)
      .values({ userId: result.user.id, timezone: timezone && isValidTimeZone(timezone) ? timezone : "UTC" })
      .onConflictDoNothing();
  } catch (error) {
    if (error instanceof APIError) return fail(error.message || "Could not create the account");
    throw error;
  }
  redirect("/app");
}

export async function signIn(form: FormData): Promise<ActionResult> {
  const parsed = credentials.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("Email or password is incorrect.");
  try {
    await auth.api.signInEmail({ body: parsed.data, headers: await headers() });
  } catch (error) {
    if (error instanceof APIError) return fail("Email or password is incorrect.");
    throw error;
  }
  redirect("/app");
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}
