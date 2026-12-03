import { computeStreaks, formatQuantity, UNIT_LABELS } from "@focuse/core";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { quickLog } from "./actions";
import type { DailyTotal, Tracker } from "./queries";

/** One row on the Today screen: today's total, the streak and a one-click log. */
export function QuickLogRow({ tracker, totals, today }: { tracker: Tracker; totals: DailyTotal[]; today: string }) {
  const todayTotal = totals.find((t) => t.date === today)?.quantity ?? 0;
  const streak = computeStreaks(
    totals.map((t) => t.date),
    today,
  ).current;
  const target = tracker.dailyTarget;
  const done = target ? todayTotal >= target : todayTotal > 0;
  const preset = tracker.defaultQuantity ?? target ?? 1;
  const inputId = `ql-${tracker.id}`;

  return (
    <li className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: tracker.color }} />
        <div className="grid min-w-0">
          <Link href={`/app/tracking/${tracker.id}`} className="truncate font-medium hover:text-accent">
            {tracker.name}
          </Link>
          <span className="tabular text-xs text-muted">
            Today {formatQuantity(todayTotal, tracker.unit)}
            {target ? ` of ${formatQuantity(target, tracker.unit)}` : ""}
            {" · "}
            {streak > 0 ? `${streak}-day streak` : "no streak yet"}
          </span>
        </div>
        {done && (
          <span className="ml-auto rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success sm:ml-2">Done</span>
        )}
      </div>
      <ActionForm action={quickLog.bind(null, tracker.id)} resetOnSuccess={false} className="flex items-center gap-2" aria-label={`Log ${tracker.name}`}>
        <label htmlFor={inputId} className="sr-only">
          Amount in {UNIT_LABELS[tracker.unit].long.toLowerCase()}
        </label>
        <input id={inputId} name="quantity" type="number" min="0" step="any" defaultValue={preset} className="input tabular w-20 text-right" />
        <span className="w-12 text-xs text-muted">{UNIT_LABELS[tracker.unit].short}</span>
        <SubmitButton size="sm" pendingLabel="…">
          + Log
        </SubmitButton>
      </ActionForm>
    </li>
  );
}
