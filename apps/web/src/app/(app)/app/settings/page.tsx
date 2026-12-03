import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field, PageHeader } from "@/components/ui";
import { updateSettings } from "@/features/settings/actions";
import { getContext } from "@/features/settings/queries";

export const metadata = { title: "Settings" };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function SettingsPage() {
  const { user, settings, today } = await getContext();
  const timezones = Intl.supportedValuesOf("timeZone");
  if (!timezones.includes(settings.timezone)) timezones.unshift(settings.timezone);
  const currencies = Intl.supportedValuesOf("currency");

  return (
    <>
      <PageHeader title="Settings" description="These decide what “today” means for your logs and how totals are shown." />
      <ActionForm action={updateSettings} resetOnSuccess={false} showSuccess className="card grid max-w-2xl gap-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name">
            <input id="name" name="name" defaultValue={user.name} required className="input" />
          </Field>
          <Field label="Email" htmlFor="email" hint="Used to sign in.">
            <input id="email" value={user.email} readOnly className="input text-muted" />
          </Field>
          <Field label="Timezone" htmlFor="timezone" hint={`Today is ${today} in this timezone.`}>
            <select id="timezone" name="timezone" defaultValue={settings.timezone} className="input">
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Base currency" htmlFor="baseCurrency" hint="Used for the income chart and new income sources.">
            <select id="baseCurrency" name="baseCurrency" defaultValue={settings.baseCurrency} className="input">
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Week starts on" htmlFor="weekStartsOn" hint="Used for weekly totals and weekly-frequency milestones.">
            <select id="weekStartsOn" name="weekStartsOn" defaultValue={String(settings.weekStartsOn)} className="input">
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div>
          <SubmitButton pendingLabel="Saving…">Save settings</SubmitButton>
        </div>
      </ActionForm>
      <p className="max-w-2xl text-sm text-muted">
        Data export and account deletion arrive in v1. Until then, <code>./scripts/backup.sh</code> saves a full copy of the
        database.
      </p>
    </>
  );
}
