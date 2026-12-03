import {
  currencyDigits,
  diffDays,
  formatLocalDate,
  formatMoney,
  formatQuantity,
  MILESTONE_RULE_LABELS,
  type LocalDate,
} from "@focuse/core";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Chip, Field, Money, ProgressBar } from "@/components/ui";
import { deleteMilestone, markAchieved, setMilestoneStatus } from "./actions";
import type { MilestoneView } from "./queries";

const nf = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

function days(n: number) {
  return `${nf.format(n)} ${n === 1 ? "day" : "days"}`;
}

/** "42 / 150 days", "1,236 / 10,000 h", money amounts, … */
export function ProgressText({ view }: { view: MilestoneView }) {
  const { milestone: m, progress: p } = view;
  switch (m.ruleType) {
    case "day_count":
      return <>{`${nf.format(p.value)} / ${days(p.target)}`}</>;
    case "cumulative":
      return <>{`${nf.format(p.value)} / ${formatQuantity(p.target, m.targetUnit ?? "count")}`}</>;
    case "streak":
      return <>{`best ${nf.format(p.value)} / ${days(p.target)}`}</>;
    case "frequency":
      return <>{`${nf.format(p.value)} / ${p.target} weeks at ${m.perWeek}×`}</>;
    case "income_total": {
      const c = m.currency ?? "USD";
      const scale = 10 ** currencyDigits(c);
      return (
        <Money>
          {formatMoney(Math.round(p.value * scale), c)} / {formatMoney(Math.round(p.target * scale), c)}
        </Money>
      );
    }
    case "manual":
      return <>{m.status === "achieved" ? "Done" : "Not yet"}</>;
  }
}

function ProjectionText({ view, today }: { view: MilestoneView; today: LocalDate }) {
  const { milestone: m, progress: p } = view;
  if (m.ruleType === "manual") return m.deadline ? <>Deadline {formatLocalDate(m.deadline)}</> : null;
  const parts: string[] = [];
  if (m.ruleType === "streak" && p.currentStreak !== undefined) parts.push(`current streak ${days(p.currentStreak)}`);
  if (p.projectedOn) {
    const inDays = diffDays(p.projectedOn, today);
    const years = inDays / 365.25;
    const span = years >= 1.5 ? `about ${nf.format(years)} years` : days(inDays);
    parts.push(`at your last-30-day pace: ${formatLocalDate(p.projectedOn)} (${span})`);
  } else if (m.ruleType !== "streak" || !p.currentStreak) {
    parts.push("no progress in the last 30 days");
  }
  if (m.deadline) parts.push(`deadline ${formatLocalDate(m.deadline)}${p.onTrack === true ? " · on track" : p.onTrack === false ? " · behind" : ""}`);
  const text = parts.join(" · ");
  return <>{text.charAt(0).toUpperCase() + text.slice(1)}</>;
}

export function MilestoneCard({ view, today, compact = false }: { view: MilestoneView; today: LocalDate; compact?: boolean }) {
  const { milestone: m, progress: p } = view;
  const sources = [...view.trackers.map((t) => t.name), ...view.sources.map((s) => s.name)];
  return (
    <article className="card grid gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="font-display text-base font-bold">{m.title}</h3>
          {!compact && sources.length > 0 && <p className="text-xs text-muted">From {sources.join(", ")}</p>}
        </div>
        <Chip color="var(--m-milestone)">{MILESTONE_RULE_LABELS[m.ruleType]}</Chip>
      </div>
      {m.ruleType !== "manual" && <ProgressBar ratio={p.ratio} label={`${m.title} progress`} />}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="tabular font-medium">
          <ProgressText view={view} />
        </span>
        {m.ruleType !== "manual" && <span className="tabular font-mono text-xs text-muted">{Math.floor(p.ratio * 100)}%</span>}
      </div>
      <p className="text-xs text-muted">
        <ProjectionText view={view} today={today} />
      </p>
      {!compact && m.description && <p className="text-sm">{m.description}</p>}
      {!compact && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {m.ruleType === "manual" && (
            <details className="basis-full">
              <summary className="btn btn-secondary btn-sm w-fit">Mark achieved</summary>
              <ActionForm action={markAchieved.bind(null, m.id)} className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
                <Field label="Achieved on" htmlFor={`ach-${m.id}`}>
                  <input id={`ach-${m.id}`} name="achievedOn" type="date" max={today} defaultValue={today} required className="input" />
                </Field>
                <Field label="Evidence link" htmlFor={`ev-${m.id}`}>
                  <input id={`ev-${m.id}`} name="evidenceUrl" type="url" placeholder="https://" className="input" />
                </Field>
                <SubmitButton size="sm">Save</SubmitButton>
              </ActionForm>
            </details>
          )}
          <ActionForm action={setMilestoneStatus.bind(null, m.id, "archived")}>
            <SubmitButton variant="ghost" size="sm">
              Archive
            </SubmitButton>
          </ActionForm>
          <ActionForm action={deleteMilestone.bind(null, m.id)} confirm={`Delete “${m.title}”?`}>
            <SubmitButton variant="ghost" size="sm">
              Delete
            </SubmitButton>
          </ActionForm>
        </div>
      )}
    </article>
  );
}
