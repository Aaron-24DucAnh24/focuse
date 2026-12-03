import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import { signupAllowed } from "@/lib/auth";
import { signIn } from "../actions";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Sign in</h1>
      <ActionForm action={signIn} resetOnSuccess={false} className="grid gap-4">
        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </Field>
        <Field label="Password" htmlFor="password">
          <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
        </Field>
        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      </ActionForm>
      {signupAllowed() && (
        <p className="text-sm text-muted">
          No account yet?{" "}
          <Link href="/sign-up" className="text-accent underline underline-offset-2">
            Create one
          </Link>
        </p>
      )}
    </>
  );
}
