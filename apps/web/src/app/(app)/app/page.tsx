import { endOfMonth, formatLocalDate, formatMoney, startOfMonth, sumByCurrency } from "@focuse/core";
import Link from "next/link";
import { EmptyState, LinkButton, Money, Section } from "@/components/ui";
import { entriesBetween } from "@/features/income/queries";
import { MilestoneCard } from "@/features/milestones/components";
import { loadMilestones } from "@/features/milestones/queries";
import { getContext } from "@/features/settings/queries";
import { QuickLogRow } from "@/features/tracking/quick-log";
import { dailyTotals, groupByTracker, listTrackers } from "@/features/tracking/queries";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const { user, settings, today } = await getContext();
  const [trackers, totals, milestones, monthEntries] = await Promise.all([
    listTrackers(user.id),
    dailyTotals(user.id),
    loadMilestones(user.id, today, settings.weekStartsOn),
    entriesBetween(user.id, startOfMonth(today), endOfMonth(today)),
  ]);
  const byTracker = groupByTracker(totals);
  const active = milestones
    .filter((m) => m.milestone.status === "active" && m.milestone.ruleType !== "manual")
    .sort((a, b) => b.progress.ratio - a.progress.ratio);
  const recentlyAchieved = milestones.filter(
    (m) => m.milestone.status === "achieved" && m.milestone.achievedOn && m.milestone.achievedOn >= startOfMonth(today),
  );
  const monthTotals = sumByCurrency(monthEntries);

  return (
    <>
      <header className="grid gap-1">
        <p className="eyebrow">{formatLocalDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        <h1 className="text-3xl font-bold">Today</h1>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Section title="Quick log" actions={<LinkButton href="/app/tracking" variant="ghost" size="sm">Manage trackers</LinkButton>}>
          {trackers.length === 0 ? (
            <EmptyState title="Start with one tracker">
              <Link href="/app/tracking" className="text-accent underline underline-offset-2">
                Create a tracker
              </Link>{" "}
              for something you practise, such as English study in minutes or running in km.
            </EmptyState>
          ) : (
            <ul className="card divide-y divide-line">
              {trackers.map((t) => (
                <QuickLogRow key={t.id} tracker={t} totals={byTracker.get(t.id) ?? []} today={today} />
              ))}
            </ul>
          )}
        </Section>

        <div className="grid content-start gap-8">
          <Section title="Milestones" actions={<LinkButton href="/app/milestones" variant="ghost" size="sm">All milestones</LinkButton>}>
            {recentlyAchieved.length > 0 && (
              <p className="rounded-md bg-accent-soft px-3 py-2 text-sm">
                Reached this month: <strong>{recentlyAchieved.map((m) => m.milestone.title).join(", ")}</strong>
              </p>
            )}
            {active.length === 0 ? (
              <EmptyState title="No milestones in progress">
                <Link href="/app/milestones/new" className="text-accent underline underline-offset-2">
                  Set one
                </Link>{" "}
                such as 150 days of exercise.
              </EmptyState>
            ) : (
              <div className="grid gap-3">
                {active.slice(0, 5).map((m) => (
                  <MilestoneCard key={m.milestone.id} view={m} today={today} compact />
                ))}
              </div>
            )}
          </Section>

          <Section
            title={`Income · ${formatLocalDate(today, { month: "long" })}`}
            actions={<LinkButton href="/app/income" variant="ghost" size="sm">Open income</LinkButton>}
          >
            <div className="card grid gap-2 p-4">
              {monthTotals.size === 0 ? (
                <p className="text-sm text-muted">Nothing recorded this month yet.</p>
              ) : (
                [...monthTotals.entries()].map(([currency, minor]) => (
                  <Money key={currency} className="font-display text-2xl font-bold">
                    {formatMoney(minor, currency)}
                  </Money>
                ))
              )}
              <p className="text-xs text-muted">
                {monthEntries.length} {monthEntries.length === 1 ? "entry" : "entries"} this month
              </p>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
