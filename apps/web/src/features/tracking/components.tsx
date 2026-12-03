import {
  addDays,
  isTimeUnit,
  startOfWeek,
  TRACKER_CATEGORIES,
  TRACKER_COLORS,
  UNIT_LABELS,
  UNITS,
  type LocalDate,
  type Unit,
} from "@focuse/core";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field } from "@/components/ui";
import type { ActionResult } from "@/lib/action";
import type { ActivityLog, DailyTotal, Tracker } from "./queries";

const CATEGORY_LABELS = { learning: "Learning", exercise: "Exercise", other: "Other" } as const;

export function TrackerForm({
  action,
  tracker,
  submitLabel,
  idPrefix = "t",
}: {
  action: (form: FormData) => Promise<ActionResult>;
  tracker?: Tracker;
  submitLabel: string;
  idPrefix?: string;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} resetOnSuccess={!tracker} showSuccess={!!tracker} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Name" htmlFor={id("name")} className="sm:col-span-3">
          <input id={id("name")} name="name" defaultValue={tracker?.name} placeholder="English study" required maxLength={60} className="input" />
        </Field>
        <Field label="Category" htmlFor={id("category")}>
          <select id={id("category")} name="category" defaultValue={tracker?.category ?? "learning"} className="input">
            {TRACKER_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Unit" htmlFor={id("unit")} hint="What one log counts.">
          <select id={id("unit")} name="unit" defaultValue={tracker?.unit ?? "minutes"} className="input">
            {UNITS.map((u) => (
              <option key={u} value={u}>
                {UNIT_LABELS[u].long}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Daily target" htmlFor={id("dailyTarget")} hint="Optional.">
          <input id={id("dailyTarget")} name="dailyTarget" type="number" min="0" step="any" defaultValue={tracker?.dailyTarget ?? ""} className="input" />
        </Field>
        <Field label="Quick-log amount" htmlFor={id("defaultQuantity")} hint="Pre-filled on the Today screen.">
          <input
            id={id("defaultQuantity")}
            name="defaultQuantity"
            type="number"
            min="0"
            step="any"
            defaultValue={tracker?.defaultQuantity ?? ""}
            className="input"
          />
        </Field>
        <fieldset className="grid gap-1 sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {TRACKER_COLORS.map((c, i) => (
              <label key={c} className="cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={c}
                  defaultChecked={tracker ? tracker.color === c : i === 0}
                  className="peer sr-only"
                />
                <span
                  className="block size-7 rounded-full border-2 border-transparent peer-checked:border-fg peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
                  style={{ background: c }}
                  aria-label={`Colour ${i + 1}`}
                />
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function LogForm({
  action,
  unit,
  today,
  log,
  submitLabel,
  idPrefix = "log",
}: {
  action: (form: FormData) => Promise<ActionResult>;
  unit: Unit;
  today: LocalDate;
  log?: ActivityLog;
  submitLabel: string;
  idPrefix?: string;
}) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <ActionForm action={action} resetOnSuccess={!log} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Date" htmlFor={id("logDate")}>
          <input id={id("logDate")} name="logDate" type="date" max={today} defaultValue={log?.logDate ?? today} required className="input" />
        </Field>
        <Field label={`Amount (${UNIT_LABELS[unit].short})`} htmlFor={id("quantity")}>
          <input id={id("quantity")} name="quantity" type="number" min="0" step="any" defaultValue={log?.quantity} required className="input" />
        </Field>
        {!isTimeUnit(unit) && (
          <Field label="Duration (min)" htmlFor={id("durationMin")}>
            <input id={id("durationMin")} name="durationMin" type="number" min="1" max="1440" defaultValue={log?.durationMin ?? ""} className="input" />
          </Field>
        )}
        <Field label="Intensity" htmlFor={id("intensity")}>
          <select id={id("intensity")} name="intensity" defaultValue={log?.intensity ?? ""} className="input">
            <option value="">—</option>
            <option value="1">1 · very easy</option>
            <option value="2">2 · easy</option>
            <option value="3">3 · moderate</option>
            <option value="4">4 · hard</option>
            <option value="5">5 · maximum</option>
          </select>
        </Field>
        <Field label="Note" htmlFor={id("note")} className="sm:col-span-2">
          <input id={id("note")} name="note" defaultValue={log?.note ?? ""} maxLength={1000} className="input" />
        </Field>
        <Field label="Link" htmlFor={id("link")} className="sm:col-span-2">
          <input id={id("link")} name="link" type="url" placeholder="https://" defaultValue={log?.link ?? ""} className="input" />
        </Field>
      </div>
      <div>
        <SubmitButton pendingLabel="Saving…">{submitLabel}</SubmitButton>
      </div>
    </ActionForm>
  );
}

/** 26 weeks of daily totals; darker cells mean closer to (or past) the daily target. */
export function Heatmap({
  totals,
  today,
  weekStartsOn,
  dailyTarget,
  unit,
  color,
}: {
  totals: DailyTotal[];
  today: LocalDate;
  weekStartsOn: number;
  dailyTarget: number | null;
  unit: Unit;
  color: string;
}) {
  const weeks = 26;
  const start = startOfWeek(addDays(today, -(weeks - 1) * 7), weekStartsOn);
  const byDate = new Map(totals.map((t) => [t.date, t.quantity]));
  const reference = dailyTarget ?? Math.max(0, ...[...byDate.entries()].filter(([d]) => d >= start).map(([, q]) => q));

  const cells: Array<{ date: LocalDate; quantity: number; level: number; future: boolean }> = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = addDays(start, i);
    const quantity = byDate.get(date) ?? 0;
    const ratio = reference > 0 ? quantity / reference : quantity > 0 ? 1 : 0;
    const level = quantity <= 0 ? 0 : ratio < 0.5 ? 1 : ratio < 1 ? 2 : 3;
    cells.push({ date, quantity, level, future: date > today });
  }
  const mix = ["var(--line)", `color-mix(in srgb, ${color} 35%, var(--line))`, `color-mix(in srgb, ${color} 65%, var(--line))`, color];

  return (
    <div className="overflow-x-auto">
      <div
        role="img"
        aria-label={`Activity over the last ${weeks} weeks`}
        className="grid w-max grid-flow-col gap-[3px]"
        style={{ gridTemplateRows: "repeat(7, 12px)", gridAutoColumns: "12px" }}
      >
        {cells.map((c) => (
          <span
            key={c.date}
            title={c.future ? undefined : `${c.date}: ${c.quantity} ${UNIT_LABELS[unit].short}`}
            className="rounded-[2px]"
            style={{ background: c.future ? "transparent" : mix[c.level] }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs text-muted">
        Less
        {mix.map((m) => (
          <span key={m} className="inline-block size-3 rounded-[2px]" style={{ background: m }} />
        ))}
        {dailyTarget ? "Target met" : "More"}
      </div>
    </div>
  );
}

export { CATEGORY_LABELS };
