import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { TimezoneField } from "@/components/timezone-field";
import { Field } from "@/components/ui";
import { signupAllowed } from "@/lib/auth";
import { signUp } from "../actions";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  if (!signupAllowed()) {
    return (
      <>
        <h1 className="text-2xl font-bold">Sign-up is closed</h1>
        <p className="text-sm text-muted">
          This installation does not accept new accounts. Set <code>ALLOW_SIGNUP=true</code> in <code>.env</code> and
          restart to open it again.
        </p>
        <Link href="/sign-in" className="btn btn-secondary">
          Go to sign in
        </Link>
      </>
    );
  }
  return (
    <>
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-sm text-muted">Everything stays in the database on this machine.</p>
      </div>
      <ActionForm action={signUp} resetOnSuccess={false} className="grid gap-4">
        <Field label="Name" htmlFor="name">
          <input id="name" name="name" autoComplete="name" required className="input" />
        </Field>
        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters.">
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </Field>
        <TimezoneField />
        <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
      </ActionForm>
      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-accent underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </>
  );
}
