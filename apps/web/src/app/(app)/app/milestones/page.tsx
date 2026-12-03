import { formatLocalDate, MILESTONE_RULE_LABELS } from "@focuse/core";
import { Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { deleteMilestone, setMilestoneStatus } from "@/features/milestones/actions";
import { MilestoneCard, ProgressText } from "@/features/milestones/components";
import { loadMilestones } from "@/features/milestones/queries";
import { getContext } from "@/features/settings/queries";

export const metadata = { title: "Milestones" };

export default async function MilestonesPage() {
  const { user, settings, today } = await getContext();
  const views = await loadMilestones(user.id, today, settings.weekStartsOn);
  const active = views.filter((v) => v.milestone.status === "active");
  const achieved = views
    .filter((v) => v.milestone.status === "achieved")
    .sort((a, b) => (b.milestone.achievedOn ?? "").localeCompare(a.milestone.achievedOn ?? ""));
  const archived = views.filter((v) => v.milestone.status === "archived");

  return (
    <>
      <PageHeader
        title="Milestones"
        description="Long goals measured from your logs and income, plus achievements you mark yourself."
        actions={
          <LinkButton href="/app/milestones/new" variant="primary">
            <Plus size={16} aria-hidden /> New milestone
          </LinkButton>
        }
      />

      <Section title="In progress">
        {active.length === 0 ? (
          <EmptyState title="No milestones in progress">
            Try “150 days of exercise” (day count) or “10,000 hours of English” (cumulative total).
          </EmptyState>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((v) => (
              <MilestoneCard key={v.milestone.id} view={v} today={today} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Achieved">
        {achieved.length === 0 ? (
          <p className="text-sm text-muted">Achieved milestones appear here with the date you reached them.</p>
        ) : (
          <ol className="grid gap-0 border-l-2 border-milestone pl-5">
            {achieved.map((v) => (
              <li key={v.milestone.id} className="relative grid gap-1 pb-5 last:pb-0">
                <span aria-hidden className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-surface bg-milestone" />
                <span className="tabular font-mono text-xs text-muted">
                  {v.milestone.achievedOn ? formatLocalDate(v.milestone.achievedOn, { day: "numeric", month: "long", year: "numeric" }) : "—"}
                </span>
                <span className="font-display font-bold">{v.milestone.title}</span>
                <span className="text-sm text-muted">
                  {MILESTONE_RULE_LABELS[v.milestone.ruleType]}
                  {v.milestone.ruleType !== "manual" && (
                    <>
                      {" · "}
                      <ProgressText view={v} />
                    </>
                  )}
                  {v.milestone.evidenceUrl && (
                    <>
                      {" · "}
                      <a href={v.milestone.evidenceUrl} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                        evidence
                      </a>
                    </>
                  )}
                </span>
                <div className="flex gap-1">
                  <ActionForm action={setMilestoneStatus.bind(null, v.milestone.id, "active")}>
                    <SubmitButton variant="ghost" size="sm" title="Return this milestone to In progress">
                      Reopen
                    </SubmitButton>
                  </ActionForm>
                  <ActionForm action={deleteMilestone.bind(null, v.milestone.id)} confirm={`Delete “${v.milestone.title}”?`}>
                    <SubmitButton variant="ghost" size="sm">
                      Delete
                    </SubmitButton>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {archived.length > 0 && (
        <Section title={`Archived (${archived.length})`}>
          <ul className="grid gap-2">
            {archived.map((v) => (
              <li key={v.milestone.id} className="flex flex-wrap items-center gap-2">
                <span>{v.milestone.title}</span>
                <ActionForm action={setMilestoneStatus.bind(null, v.milestone.id, "active")}>
                  <SubmitButton variant="ghost" size="sm">
                    Restore
                  </SubmitButton>
                </ActionForm>
                <ActionForm action={deleteMilestone.bind(null, v.milestone.id)} confirm={`Delete “${v.milestone.title}”?`}>
                  <SubmitButton variant="ghost" size="sm">
                    Delete
                  </SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
