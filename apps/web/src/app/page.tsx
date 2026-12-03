import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const MODULES = [
  { name: "Tracking", color: "var(--m-tracking)", text: "Log learning and exercise in a couple of taps. Streaks and a heatmap show the habit forming." },
  { name: "Milestones", color: "var(--m-milestone)", text: "150 days of exercise. 10,000 hours of English. Progress is computed from your logs, with an honest projection." },
  { name: "Income", color: "var(--m-income)", text: "Every income stream in one private ledger, by month and year, in each currency you are paid in." },
];

export default async function LandingPage() {
  if (await getSession()) redirect("/app");
  return (
    <main className="mx-auto grid max-w-5xl gap-14 px-4 py-14 sm:px-6">
      <header className="grid gap-6">
        <p className="font-display text-xl font-bold">
          focuse<span className="text-accent">.</span>
        </p>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          Private progress today. Public proof later.
        </h1>
        <p className="max-w-2xl text-lg text-muted">
          One place for the learning and exercise you do every day, the milestones those days add up to, and the income you
          earn.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/sign-in" className="btn btn-primary">
            Sign in
          </Link>
          <Link href="/sign-up" className="btn btn-secondary">
            Create account
          </Link>
        </div>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        {MODULES.map((m) => (
          <article key={m.name} className="card grid content-start gap-2 p-5" style={{ borderTop: `3px solid ${m.color}` }}>
            <h2 className="text-lg font-bold">{m.name}</h2>
            <p className="text-sm text-muted">{m.text}</p>
          </article>
        ))}
      </section>
      <footer className="text-sm text-muted">MVP · running locally on this machine.</footer>
    </main>
  );
}
