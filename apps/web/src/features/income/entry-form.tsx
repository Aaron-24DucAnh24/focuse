"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/action";

interface Props {
  action: (form: FormData) => Promise<ActionResult>;
  sources: Array<{ id: string; name: string; defaultCurrency: string }>;
  currencies: string[];
  defaultDate: string;
  maxDate: string;
  entry?: { incomeSourceId: string; amount: string; currency: string; receivedOn: string; amountKind: "net" | "gross"; note: string | null };
  submitLabel: string;
  idPrefix?: string;
}

export function EntryForm({ action, sources, currencies, defaultDate, maxDate, entry, submitLabel, idPrefix = "entry" }: Props) {
  const first = sources[0];
  const [currency, setCurrency] = useState(entry?.currency ?? first?.defaultCurrency ?? "USD");
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <ActionForm action={action} resetOnSuccess={!entry} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-6">
        <Field label="Source" htmlFor={id("source")} className="sm:col-span-2">
          <select
            id={id("source")}
            name="incomeSourceId"
            defaultValue={entry?.incomeSourceId ?? first?.id}
            onChange={(e) => {
              const s = sources.find((x) => x.id === e.target.value);
              if (s && !entry) setCurrency(s.defaultCurrency);
            }}
            className="input"
          >
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Amount" htmlFor={id("amount")} className="sm:col-span-2">
          <input id={id("amount")} name="amount" inputMode="decimal" autoComplete="off" defaultValue={entry?.amount} placeholder="2450.00" required className="input tabular" />
        </Field>
        <Field label="Currency" htmlFor={id("currency")}>
          <select id={id("currency")} name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className="input">
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Net or gross" htmlFor={id("kind")}>
          <select id={id("kind")} name="amountKind" defaultValue={entry?.amountKind ?? "net"} className="input">
            <option value="net">Net</option>
            <option value="gross">Gross</option>
          </select>
        </Field>
        <Field label="Received on" htmlFor={id("date")} className="sm:col-span-2">
          <input id={id("date")} name="receivedOn" type="date" max={maxDate} defaultValue={entry?.receivedOn ?? defaultDate} required className="input" />
        </Field>
        <Field label="Note" htmlFor={id("note")} className="sm:col-span-4">
          <input id={id("note")} name="note" maxLength={1000} defaultValue={entry?.note ?? ""} className="input" />
        </Field>
      </div>
      <div>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}
