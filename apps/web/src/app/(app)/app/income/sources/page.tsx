import { INCOME_TYPE_LABELS } from "@focuse/core";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Chip, EmptyState, PageHeader, Section } from "@/components/ui";
import { createSource, deleteSource, setSourceActive, updateSource } from "@/features/income/actions";
import { entryCountsBySource, listSources } from "@/features/income/queries";
import { SourceForm } from "@/features/income/source-form";
import { getContext } from "@/features/settings/queries";

export const metadata = { title: "Income sources" };

export default async function SourcesPage() {
  const { user, settings } = await getContext();
  const [sources, counts] = await Promise.all([listSources(user.id), entryCountsBySource(user.id)]);
  const currencies = Intl.supportedValuesOf("currency");

  return (
    <>
      <PageHeader
        title="Income sources"
        description="Where your money comes from. Deactivated sources keep their history but disappear from the entry form."
        actions={
          <Link href="/app/income" className="btn btn-ghost">
            Back to income
          </Link>
        }
      />
      <Section title="Add a source">
        <div className="card p-5">
          <SourceForm action={createSource} baseCurrency={settings.baseCurrency} currencies={currencies} submitLabel="Add source" idPrefix="new-src" />
        </div>
      </Section>
      <Section title={`Your sources (${sources.length})`}>
        {sources.length === 0 ? (
          <EmptyState title="No sources yet">Add your salary, clients or investments above.</EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {sources.map((s) => {
              const n = counts.get(s.id) ?? 0;
              return (
                <li key={s.id} className="grid gap-2 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={`font-medium ${s.isActive ? "" : "text-muted line-through"}`}>{s.name}</span>
                    <Chip color="var(--m-income)">{INCOME_TYPE_LABELS[s.type]}</Chip>
                    <span className="font-mono text-xs text-muted">{s.defaultCurrency}</span>
                    <span className="text-xs text-muted">
                      {n} {n === 1 ? "entry" : "entries"}
                    </span>
                    <div className="ml-auto flex gap-1">
                      <ActionForm action={setSourceActive.bind(null, s.id, !s.isActive)}>
                        <SubmitButton variant="ghost" size="sm">
                          {s.isActive ? "Deactivate" : "Activate"}
                        </SubmitButton>
                      </ActionForm>
                      {n === 0 && (
                        <ActionForm action={deleteSource.bind(null, s.id)} confirm={`Delete “${s.name}”?`}>
                          <SubmitButton variant="ghost" size="sm">
                            Delete
                          </SubmitButton>
                        </ActionForm>
                      )}
                    </div>
                  </div>
                  <details>
                    <summary className="w-fit text-xs text-muted hover:text-fg">Edit source</summary>
                    <div className="pt-3">
                      <SourceForm
                        action={updateSource.bind(null, s.id)}
                        source={s}
                        baseCurrency={settings.baseCurrency}
                        currencies={currencies}
                        submitLabel="Save source"
                        idPrefix={`src-${s.id}`}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}
