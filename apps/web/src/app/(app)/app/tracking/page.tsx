import { computeStreaks, formatQuantity, startOfWeek, UNIT_LABELS } from "@focuse/core";
import Link from "next/link";
import { Chip, EmptyState, PageHeader, Section } from "@/components/ui";
import { getContext } from "@/features/settings/queries";
import { createTracker } from "@/features/tracking/actions";
import { CATEGORY_LABELS, TrackerForm } from "@/features/tracking/components";
import { dailyTotals, groupByTracker, listTrackers, sumBetween } from "@/features/tracking/queries";

export const metadata = { title: "Tracking" };

export default async function TrackingPage() {
  const { user, settings, today } = await getContext();
  const [all, totals] = await Promise.all([listTrackers(user.id, { includeArchived: true }), dailyTotals(user.id)]);
  const byTracker = groupByTracker(totals);
  const active = all.filter((t) => !t.archivedAt);
  const archived = all.filter((t) => t.archivedAt);
  const weekStart = startOfWeek(today, settings.weekStartsOn);

  return (
    <>
      <PageHeader title="Tracking" description="Everything you practise. Each tracker counts one unit: minutes of English, kilometres run, pages read." />

      {active.length === 0 ? (
        <EmptyState title="No trackers yet">Create your first one below, for example “English study” in minutes or “Running” in km.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((t) => {
            const list = byTracker.get(t.id) ?? [];
            const streaks = computeStreaks(
              list.map((d) => d.date),
              today,
            );
            return (
              <li key={t.id}>
                <Link
                  href={`/app/tracking/${t.id}`}
                  className="card grid gap-3 p-4 hover:border-accent"
                  style={{ borderLeft: `4px solid ${t.color}` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-lg font-bold">{t.name}</span>
                    <Chip>{CATEGORY_LABELS[t.category]}</Chip>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="eyebrow">This week</dt>
                      <dd className="tabular font-medium">{formatQuantity(sumBetween(list, weekStart, today), t.unit)}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow">Streak</dt>
                      <dd className="tabular font-medium">
                        {streaks.current} {streaks.current === 1 ? "day" : "days"}
                      </dd>
                    </div>
                  </dl>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Section title="New tracker">
        <div className="card p-5">
          <TrackerForm action={createTracker} submitLabel="Create tracker" idPrefix="new" />
        </div>
      </Section>

      {archived.length > 0 && (
        <Section title={`Archived (${archived.length})`}>
          <ul className="grid gap-2">
            {archived.map((t) => (
              <li key={t.id}>
                <Link href={`/app/tracking/${t.id}`} className="text-accent underline underline-offset-2">
                  {t.name}
                </Link>{" "}
                <span className="text-sm text-muted">· {UNIT_LABELS[t.unit].long}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
