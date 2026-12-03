import { INCOME_TYPE_LABELS, INCOME_TYPES } from "@focuse/core";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/action";
import type { IncomeSource } from "./queries";

export function SourceForm({
  action,
  source,
  baseCurrency,
  currencies,
  submitLabel,
  idPrefix = "src",
}: {
  action: (form: FormData) => Promise<ActionResult>;
  source?: IncomeSource;
  baseCurrency: string;
  currencies: string[];
  submitLabel: string;
  idPrefix?: string;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} resetOnSuccess={!source} showSuccess={!!source} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Name" htmlFor={id("name")} className="sm:col-span-2">
          <input id={id("name")} name="name" defaultValue={source?.name} placeholder="Acme Corp salary" required maxLength={80} className="input" />
        </Field>
        <Field label="Type" htmlFor={id("type")}>
          <select id={id("type")} name="type" defaultValue={source?.type ?? "salary"} className="input">
            {INCOME_TYPES.map((t) => (
              <option key={t} value={t}>
                {INCOME_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Usual currency" htmlFor={id("currency")}>
          <select id={id("currency")} name="defaultCurrency" defaultValue={source?.defaultCurrency ?? baseCurrency} className="input">
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note" htmlFor={id("note")} className="sm:col-span-4">
          <input id={id("note")} name="note" defaultValue={source?.note ?? ""} maxLength={1000} className="input" />
        </Field>
      </div>
      <div>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
