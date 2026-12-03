import { incomeSources } from "@focuse/db";
import { and, asc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/ui";
import { createMilestone } from "@/features/milestones/actions";
import { NewMilestoneForm } from "@/features/milestones/new-milestone-form";
import { getContext } from "@/features/settings/queries";
import { listTrackers } from "@/features/tracking/queries";
import { db } from "@/lib/db";

export const metadata = { title: "New milestone" };

export default async function NewMilestonePage() {
  const { user, settings, today } = await getContext();
  const [trackers, sources] = await Promise.all([
    listTrackers(user.id),
    db
      .select({ id: incomeSources.id, name: incomeSources.name, defaultCurrency: incomeSources.defaultCurrency })
      .from(incomeSources)
      .where(and(eq(incomeSources.userId, user.id), eq(incomeSources.isActive, true)))
      .orderBy(asc(incomeSources.name)),
  ]);
  return (
    <>
      <PageHeader title="New milestone" description="Progress is worked out from your logs, so backfilled days count too." />
      <div className="max-w-3xl">
        <NewMilestoneForm
          action={createMilestone}
          trackers={trackers.map((t) => ({ id: t.id, name: t.name, unit: t.unit }))}
          sources={sources}
          today={today}
          baseCurrency={settings.baseCurrency}
          currencies={Intl.supportedValuesOf("currency")}
        />
      </div>
    </>
  );
}
