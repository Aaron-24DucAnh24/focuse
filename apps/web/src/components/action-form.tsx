"use client";

import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/action";

const PendingContext = createContext(false);

interface ActionFormProps {
  action: (form: FormData) => Promise<ActionResult | void>;
  children: ReactNode;
  className?: string;
  /** Clear the fields after a successful save (default true). */
  resetOnSuccess?: boolean;
  /** Ask before submitting, e.g. for deletes. */
  confirm?: string;
  /** Show the action's success message under the form. */
  showSuccess?: boolean;
  "aria-label"?: string;
}

/**
 * Submits a form to a server action without a page reload, keeps the typed
 * values when the action returns an error, and shows that error inline.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = true,
  confirm,
  showSuccess = false,
  ...rest
}: ActionFormProps) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      {...rest}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        startTransition(async () => {
          const r = (await action(data)) ?? null;
          setResult(r);
          if (r?.ok && resetOnSuccess) form.reset();
        });
      }}
    >
      <PendingContext.Provider value={pending}>{children}</PendingContext.Provider>
      {result && !result.ok && (
        <p role="alert" className="mt-2 basis-full rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
          {result.error}
        </p>
      )}
      {showSuccess && result?.ok && result.message && (
        <p role="status" className="mt-2 basis-full text-sm text-success">
          {result.message}
        </p>
      )}
    </form>
  );
}

export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  size,
  className = "",
  title,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm";
  className?: string;
  title?: string;
}) {
  const pending = useContext(PendingContext);
  return (
    <button
      type="submit"
      disabled={pending}
      title={title}
      className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
