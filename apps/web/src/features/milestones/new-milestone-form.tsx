"use client";

import { canConvert, MILESTONE_RULE_LABELS, MILESTONE_RULES, UNIT_LABELS, UNITS, type MilestoneRule, type Unit } from "@focuse/core";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/action";

const RULE_HELP: Record<MilestoneRule, string> = {
  day_count: "Days with at least one log, e.g. 150 days of exercise.",
  cumulative: "Total amount logged, e.g. 10,000 hours of English.",
  streak: "Consecutive days with a log, e.g. a 60-day reading streak.",
  frequency: "Weeks where you logged enough days, e.g. 3 gym days a week for 12 weeks.",
  income_total: "Income received from chosen sources, e.g. first 10,000 USD from freelance.",
  manual: "Something you mark done yourself, e.g. passed IELTS 7.5.",
};

const TARGET_LABEL: Partial<Record<MilestoneRule, string>> = {
  day_count: "Target (days)",
  cumulative: "Target amount",
  streak: "Target streak (days)",
  frequency: "Target (weeks)",
  income_total: "Target amount",
};

interface Props {
  action: (form: FormData) => Promise<ActionResult>;
  trackers: Array<{ id: string; name: string; unit: Unit }>;
  sources: Array<{ id: string; name: string; defaultCurrency: string }>;
  today: string;
  baseCurrency: string;
  currencies: string[];
}

export function NewMilestoneForm({ action, trackers, sources, today, baseCurrency, currencies }: Props) {
  const [rule, setRule] = useState<MilestoneRule>("day_count");
  const [targetUnit, setTargetUnit] = useState<Unit>("hours");
  const usesTrackers = rule === "day_count" || rule === "cumulative" || rule === "streak" || rule === "frequency";

  return (
    <ActionForm action={action} resetOnSuccess={false} className="card grid gap-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" htmlFor="title" className="sm:col-span-2">
          <input id="title" name="title" required maxLength={120} placeholder="10,000 hours of English" className="input" />
        </Field>
        <Field label="Type" htmlFor="ruleType" hint={RULE_HELP[rule]} className="sm:col-span-2">
          <select id="ruleType" name="ruleType" value={rule} onChange={(e) => setRule(e.target.value as MilestoneRule)} className="input">
            {MILESTONE_RULES.map((r) => (
              <option key={r} value={r}>
                {MILESTONE_RULE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>

        {rule !== "manual" && (
          <Field label={TARGET_LABEL[rule] ?? "Target"} htmlFor="targetValue">
            <input id="targetValue" name="targetValue" type="number" min="0" step="any" required className="input" />
          </Field>
        )}
        {rule === "cumulative" && (
          <Field label="Target unit" htmlFor="targetUnit">
            <select id="targetUnit" name="targetUnit" value={targetUnit} onChange={(e) => setTargetUnit(e.target.value as Unit)} className="input">
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {UNIT_LABELS[u].long}
                </option>
              ))}
            </select>
          </Field>
        )}
        {rule === "frequency" && (
          <Field label="Days per week" htmlFor="perWeek">
            <input id="perWeek" name="perWeek" type="number" min="1" max="7" defaultValue={3} required className="input" />
          </Field>
        )}
        {rule === "income_total" && (
          <Field label="Currency" htmlFor="currency" hint="Only entries in this currency count.">
            <select id="currency" name="currency" defaultValue={baseCurrency} className="input">
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        )}

        {usesTrackers && (
          <fieldset className="grid gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm font-medium">Count logs from</legend>
            {trackers.length === 0 ? (
              <p className="text-sm text-muted">Create a tracker first, on the Tracking page.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {trackers.map((t) => {
                  const disabled = rule === "cumulative" && !canConvert(t.unit, targetUnit);
                  return (
                    <label
                      key={t.id}
                      className={`flex items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm ${disabled ? "opacity-50" : "cursor-pointer hover:bg-surface-2"}`}
                      title={disabled ? `Counted in ${UNIT_LABELS[t.unit].long.toLowerCase()}` : undefined}
                    >
                      <input type="checkbox" name="trackerIds" value={t.id} disabled={disabled} />
                      {t.name}
                      <span className="text-xs text-muted">{UNIT_LABELS[t.unit].short}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        )}

        {rule === "income_total" && (
          <fieldset className="grid gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm font-medium">Count income from</legend>
            {sources.length === 0 ? (
              <p className="text-sm text-muted">Add an income source first, on the Income page.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sources.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-1.5 text-sm hover:bg-surface-2">
                    <input type="checkbox" name="incomeSourceIds" value={s.id} />
                    {s.name}
                    <span className="text-xs text-muted">{s.defaultCurrency}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        {rule !== "manual" && (
          <Field label="Count from" htmlFor="startDate" hint="Logs before this date don’t count. Pick an earlier date to include past history.">
            <input id="startDate" name="startDate" type="date" defaultValue={today} required className="input" />
          </Field>
        )}
        {rule === "manual" && <input type="hidden" name="startDate" value={today} />}
        <Field label="Deadline" htmlFor="deadline" hint="Optional.">
          <input id="deadline" name="deadline" type="date" className="input" />
        </Field>

        {rule === "manual" && (
          <>
            <Field label="Already achieved on" htmlFor="achievedOn" hint="Leave empty if it’s still a goal.">
              <input id="achievedOn" name="achievedOn" type="date" max={today} className="input" />
            </Field>
            <Field label="Evidence link" htmlFor="evidenceUrl" hint="Optional: certificate, result page, photo.">
              <input id="evidenceUrl" name="evidenceUrl" type="url" placeholder="https://" className="input" />
            </Field>
          </>
        )}

        <Field label="Description" htmlFor="description" className="sm:col-span-2">
          <textarea id="description" name="description" maxLength={1000} className="input" />
        </Field>
      </div>
      <div className="flex gap-2">
        <SubmitButton pendingLabel="Creating…">Create milestone</SubmitButton>
      </div>
    </ActionForm>
  );
}
