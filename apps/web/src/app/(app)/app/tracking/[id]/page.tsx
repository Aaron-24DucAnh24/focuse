import { computeStreaks, formatLocalDate, formatQuantity, startOfMonth, startOfWeek, UNIT_LABELS } from "@focuse/core";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Chip, EmptyState, PageHeader, Section, Stat } from "@/components/ui";
import { getContext } from "@/features/settings/queries";
import { addLog, deleteLog, deleteTracker, setTrackerArchived, updateLog, updateTracker } from "@/features/tracking/actions";
import { CATEGORY_LABELS, Heatmap, LogForm, TrackerForm } from "@/features/tracking/components";
import { dailyTotals, getTracker, listLogs, sumBetween } from "@/features/tracking/queries";

export const metadata = { title: "Tracker" };

export default async function TrackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { user, settings, today } = await getContext();
  const tracker = await getTracker(user.id, id);
  if (!tracker) notFound();

  const [totals, logs] = await Promise.all([dailyTotals(user.id, { trackerId: id }), listLogs(user.id, id)]);
  const streaks = computeStreaks(
    totals.map((t) => t.date),
    today,
  );
  const unit = tracker.unit;
  const allTime = sumBetween(totals, "0000-01-01", today);

  return (
    <>
      <PageHeader
        title={tracker.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Chip color={tracker.color}>{CATEGORY_LABELS[tracker.category]}</Chip>
            <span>
              Counted in {UNIT_LABELS[unit].long.toLowerCase()}
              {tracker.dailyTarget ? ` · daily target ${formatQuantity(tracker.dailyTarget, unit)}` : ""}
              {tracker.archivedAt ? " · archived" : ""}
            </span>
          </span>
        }
        actions={
          <Link href="/app/tracking" className="btn btn-ghost">
            All trackers
          </Link>
        }
      />

      <div className="card grid gap-6 p-5">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-5">
          <Stat label="Current streak" value={`${streaks.current} d`} />
          <Stat label="Longest streak" value={`${streaks.longest} d`} />
          <Stat label="This week" value={formatQuantity(sumBetween(totals, startOfWeek(today, settings.weekStartsOn), today), unit)} />
          <Stat label="This month" value={formatQuantity(sumBetween(totals, startOfMonth(today), today), unit)} />
          <Stat label="All time" value={formatQuantity(allTime, unit)} hint={`${totals.length} days logged`} />
        </div>
        <Heatmap totals={totals} today={today} weekStartsOn={settings.weekStartsOn} dailyTarget={tracker.dailyTarget} unit={unit} color={tracker.color} />
      </div>

      <Section title="Log a session">
        <div className="card p-5">
          <LogForm action={addLog.bind(null, tracker.id)} unit={unit} today={today} submitLabel="Save log" idPrefix="new-log" />
        </div>
      </Section>

      <Section title="History">
        {logs.length === 0 ? (
          <EmptyState title="Nothing logged yet">Use the form above, or the quick-log on the Today screen.</EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {logs.map((log) => (
              <li key={log.id} className="grid gap-2 px-4 py-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="tabular w-28 font-mono text-sm text-muted">{formatLocalDate(log.logDate)}</span>
                  <span className="tabular font-medium">{formatQuantity(log.quantity, unit)}</span>
                  {log.durationMin && <span className="text-sm text-muted">{log.durationMin} min</span>}
                  {log.intensity && <span className="text-sm text-muted">intensity {log.intensity}/5</span>}
                  {log.note && <span className="min-w-0 flex-1 text-sm">{log.note}</span>}
                  {log.link && (
                    <a href={log.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-accent">
                      Link <ExternalLink size={12} aria-hidden />
                    </a>
                  )}
                  <ActionForm action={deleteLog.bind(null, log.id)} confirm="Delete this log?" className="ml-auto">
                    <SubmitButton variant="ghost" size="sm">
                      Delete
                    </SubmitButton>
                  </ActionForm>
                </div>
                <details>
                  <summary className="w-fit text-xs text-muted hover:text-fg">Edit log</summary>
                  <div className="pt-3">
                    <LogForm action={updateLog.bind(null, log.id)} unit={unit} today={today} log={log} submitLabel="Save changes" idPrefix={`log-${log.id}`} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tracker settings">
        <div className="card grid gap-5 p-5">
          <TrackerForm action={updateTracker.bind(null, tracker.id)} tracker={tracker} submitLabel="Save tracker" idPrefix="edit" />
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <ActionForm action={setTrackerArchived.bind(null, tracker.id, !tracker.archivedAt)}>
              <SubmitButton variant="secondary">{tracker.archivedAt ? "Restore tracker" : "Archive tracker"}</SubmitButton>
            </ActionForm>
            <ActionForm action={deleteTracker.bind(null, tracker.id)} confirm={`Delete “${tracker.name}” and all ${totals.length} days of logs? This cannot be undone.`}>
              <SubmitButton variant="danger">Delete tracker</SubmitButton>
            </ActionForm>
          </div>
          <p className="text-sm text-muted">Archiving hides the tracker from Today but keeps its history and milestone progress.</p>
        </div>
      </Section>
    </>
  );
}
