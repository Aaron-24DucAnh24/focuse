import {
  addMonths,
  endOfMonth,
  formatLocalDate,
  formatMoney,
  INCOME_TYPE_LABELS,
  minorToDecimalString,
  monthStart,
  sumByCurrency,
  toMajor,
  type IncomeType,
} from "@focuse/core";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { EmptyState, LinkButton, Money, PageHeader, Section, Stat } from "@/components/ui";
import { createEntry, deleteEntry, updateEntry } from "@/features/income/actions";
import { EntryForm } from "@/features/income/entry-form";
import { entriesBetween, listSources, monthlyTotals } from "@/features/income/queries";
import { YearChart } from "@/features/income/year-chart";
import { getContext } from "@/features/settings/queries";

export const metadata = { title: "Income" };

type SearchParams = Promise<{ view?: string; m?: string; y?: string }>;

export default async function IncomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const view = sp.view === "year" ? "year" : "month";
  const month = sp.m && monthStart(sp.m) ? sp.m : ctx.today.slice(0, 7);
  const year = sp.y && /^\d{4}$/.test(sp.y) ? Number(sp.y) : Number(ctx.today.slice(0, 4));

  const tab = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-sm ${active ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"}`;

  return (
    <>
      <PageHeader
        title="Income"
        description="Private to you. Amounts stay in the currency you were paid in; each currency has its own total."
        actions={<LinkButton href="/app/income/sources">Income sources</LinkButton>}
      />
      <nav aria-label="Income view" className="flex gap-1">
        <Link href={`/app/income?view=month&m=${view === "year" ? `${year}-${ctx.today.slice(5, 7)}` : month}`} className={tab(view === "month")} aria-current={view === "month" ? "page" : undefined}>
          Month
        </Link>
        <Link href={`/app/income?view=year&y=${view === "month" ? month.slice(0, 4) : year}`} className={tab(view === "year")} aria-current={view === "year" ? "page" : undefined}>
          Year
        </Link>
      </nav>
      {view === "month" ? <MonthView month={month} ctx={ctx} /> : <YearView year={year} ctx={ctx} />}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof getContext>>;

function PeriodNav({ label, prev, next }: { label: string; prev: string; next: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link href={prev} className="btn btn-ghost btn-sm" aria-label="Previous">
        <ChevronLeft size={16} aria-hidden />
      </Link>
      <h2 className="min-w-44 text-center text-xl font-bold">{label}</h2>
      <Link href={next} className="btn btn-ghost btn-sm" aria-label="Next">
        <ChevronRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

function Totals({ totals }: { totals: Map<string, number> }) {
  if (totals.size === 0) return <Stat label="Total" value={<Money>—</Money>} />;
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-4">
      {[...totals.entries()].map(([currency, minor]) => (
        <Stat key={currency} label={`Total · ${currency}`} value={<Money>{formatMoney(minor, currency)}</Money>} />
      ))}
    </div>
  );
}

async function MonthView({ month, ctx }: { month: string; ctx: Ctx }) {
  const start = monthStart(month)!;
  const end = endOfMonth(start);
  const [entries, sources] = await Promise.all([entriesBetween(ctx.user.id, start, end), listSources(ctx.user.id)]);
  const activeSources = sources.filter((s) => s.isActive);
  const currencies = Intl.supportedValuesOf("currency");
  const totals = sumByCurrency(entries);

  const group = (key: (e: (typeof entries)[number]) => string, label: (e: (typeof entries)[number]) => string) => {
    const map = new Map<string, { label: string; currency: string; total: number; n: number }>();
    for (const e of entries) {
      const k = `${key(e)}|${e.currency}`;
      const g = map.get(k) ?? { label: label(e), currency: e.currency, total: 0, n: 0 };
      g.total += e.amountMinor;
      g.n += 1;
      map.set(k, g);
    }
    return [...map.values()].sort((a, b) => a.currency.localeCompare(b.currency) || b.total - a.total);
  };
  const bySource = group((e) => e.sourceId, (e) => e.sourceName);
  const byType = group((e) => e.sourceType, (e) => INCOME_TYPE_LABELS[e.sourceType as IncomeType]);
  const isCurrentMonth = ctx.today.startsWith(month);

  return (
    <>
      <PeriodNav
        label={formatLocalDate(start, { month: "long", year: "numeric" })}
        prev={`/app/income?view=month&m=${addMonths(month, -1)}`}
        next={`/app/income?view=month&m=${addMonths(month, 1)}`}
      />
      <div className="card grid gap-6 p-5">
        <Totals totals={totals} />
        {entries.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            <BreakdownTable title="By source" rows={bySource} />
            <BreakdownTable title="By type" rows={byType} />
          </div>
        )}
      </div>

      <Section title="Add income">
        {activeSources.length === 0 ? (
          <EmptyState title="Add an income source first">
            Sources are where money comes from: a salary, a client, a dividend.{" "}
            <Link href="/app/income/sources" className="text-accent underline underline-offset-2">
              Add a source
            </Link>
          </EmptyState>
        ) : (
          <div className="card p-5">
            <EntryForm
              action={createEntry}
              sources={activeSources}
              currencies={currencies}
              defaultDate={isCurrentMonth ? ctx.today : start}
              maxDate={ctx.today}
              submitLabel="Add income"
              idPrefix="new-entry"
            />
          </div>
        )}
      </Section>

      <Section title={`Entries (${entries.length})`}>
        {entries.length === 0 ? (
          <p className="text-sm text-muted">No income recorded for this month.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {entries.map((e) => (
              <li key={e.id} className="grid gap-2 px-4 py-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="tabular w-24 font-mono text-sm text-muted">{formatLocalDate(e.receivedOn, { day: "numeric", month: "short" })}</span>
                  <span className="min-w-0 flex-1 font-medium">
                    {e.sourceName}
                    {e.note && <span className="ml-2 text-sm font-normal text-muted">{e.note}</span>}
                  </span>
                  <span className="text-xs text-muted uppercase">{e.amountKind}</span>
                  <Money className="font-medium">{formatMoney(e.amountMinor, e.currency)}</Money>
                  <ActionForm action={deleteEntry.bind(null, e.id)} confirm="Delete this income entry?">
                    <SubmitButton variant="ghost" size="sm">
                      Delete
                    </SubmitButton>
                  </ActionForm>
                </div>
                <details>
                  <summary className="w-fit text-xs text-muted hover:text-fg">Edit entry</summary>
                  <div className="pt-3">
                    <EntryForm
                      action={updateEntry.bind(null, e.id)}
                      sources={sources}
                      currencies={currencies}
                      defaultDate={e.receivedOn}
                      maxDate={ctx.today}
                      entry={{
                        incomeSourceId: e.sourceId,
                        amount: minorToDecimalString(e.amountMinor, e.currency),
                        currency: e.currency,
                        receivedOn: e.receivedOn,
                        amountKind: e.amountKind,
                        note: e.note,
                      }}
                      submitLabel="Save changes"
                      idPrefix={`entry-${e.id}`}
                    />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function BreakdownTable({ title, rows }: { title: string; rows: Array<{ label: string; currency: string; total: number; n: number }> }) {
  return (
    <div className="grid content-start gap-2">
      <h3 className="eyebrow">{title}</h3>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.label}|${r.currency}`} className="border-b border-line last:border-0">
              <td className="py-1.5 pr-3">
                {r.label} <span className="text-xs text-muted">· {r.n}</span>
              </td>
              <td className="py-1.5 text-right">
                <Money>{formatMoney(r.total, r.currency)}</Money>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function YearView({ year, ctx }: { year: number; ctx: Ctx }) {
  const rows = await monthlyTotals(ctx.user.id, `${year - 1}-01-01`, `${year}-12-31`);
  const totalFor = (y: number, currency: string, mm?: string) =>
    rows
      .filter((r) => r.currency === currency && r.month.startsWith(mm ? `${y}-${mm}` : `${y}-`))
      .reduce((s, r) => s + r.total, 0);

  const currencies = [...new Set(rows.map((r) => r.currency))].sort((a, b) =>
    a === ctx.settings.baseCurrency ? -1 : b === ctx.settings.baseCurrency ? 1 : a.localeCompare(b),
  );
  const chartCurrency = currencies[0];

  const change = (now: number, before: number) => {
    if (before === 0) return now > 0 ? "new" : "—";
    const pct = ((now - before) / before) * 100;
    return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
  };

  return (
    <>
      <PeriodNav label={String(year)} prev={`/app/income?view=year&y=${year - 1}`} next={`/app/income?view=year&y=${year + 1}`} />
      {currencies.length === 0 ? (
        <EmptyState title={`No income recorded for ${year - 1} or ${year}`}>Add entries in the Month view.</EmptyState>
      ) : (
        <>
          <div className="card grid gap-5 p-5">
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              {currencies.map((c) => {
                const now = totalFor(year, c);
                const before = totalFor(year - 1, c);
                return (
                  <Stat
                    key={c}
                    label={`${year} · ${c}`}
                    value={<Money>{formatMoney(now, c)}</Money>}
                    hint={
                      <>
                        {year - 1}: <Money>{formatMoney(before, c)}</Money> · {change(now, before)}
                      </>
                    }
                  />
                );
              })}
            </div>
            {chartCurrency && (
              <>
                <h3 className="eyebrow">Monthly · {chartCurrency}</h3>
                <YearChart
                  year={year}
                  currency={chartCurrency}
                  data={MONTHS.map((label, i) => {
                    const mm = String(i + 1).padStart(2, "0");
                    return {
                      month: label,
                      current: toMajor(totalFor(year, chartCurrency, mm), chartCurrency),
                      previous: toMajor(totalFor(year - 1, chartCurrency, mm), chartCurrency),
                    };
                  })}
                />
              </>
            )}
          </div>
          {chartCurrency && (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th className="eyebrow px-4 py-2 font-normal">Month</th>
                    <th className="eyebrow px-4 py-2 text-right font-normal">{year}</th>
                    <th className="eyebrow px-4 py-2 text-right font-normal">{year - 1}</th>
                    <th className="eyebrow px-4 py-2 text-right font-normal">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {MONTHS.map((label, i) => {
                    const mm = String(i + 1).padStart(2, "0");
                    const now = totalFor(year, chartCurrency, mm);
                    const before = totalFor(year - 1, chartCurrency, mm);
                    return (
                      <tr key={label} className="border-b border-line last:border-0">
                        <td className="px-4 py-2">
                          <Link href={`/app/income?view=month&m=${year}-${mm}`} className="hover:text-accent">
                            {label}
                          </Link>
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Money>{now ? formatMoney(now, chartCurrency) : "—"}</Money>
                        </td>
                        <td className="px-4 py-2 text-right text-muted">
                          <Money>{before ? formatMoney(before, chartCurrency) : "—"}</Money>
                        </td>
                        <td className="tabular px-4 py-2 text-right text-muted">{change(now, before)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
