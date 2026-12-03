# focuse — MVP Specification

> Version 1.1 · 1 December 2026 · Builds on [development-plan.md](development-plan.md) (phases P0–P3)
>
> **Status:** built and running in Docker on this machine. See [§12 Verification](#12-verification).

## 1. Goal

Replace every spreadsheet and app you currently use for **daily learning and exercise logs, personal milestones and income**, running entirely on this machine.

**The MVP is done when:**

1. You have logged in focuse every day for 14 days in a row.
2. "150 days of exercise" and "10,000 h of English" (or your real equivalents) show correct progress.
3. This year's income is entered and the month and year views match your own records.
4. `docker compose up -d` on a fresh clone brings the whole app up with no other setup than copying `.env.example` to `.env`.

## 2. Review decisions and what they change

| Decision | Consequence for the MVP |
|---|---|
| **A native mobile app follows once the web works well** | All business rules live in `packages/core` (pure TypeScript, no Next.js imports) so the future Expo app reuses them. Server actions stay thin wrappers around those rules. No REST API yet; it is added together with the mobile app. |
| **The MVP is served locally; everything runs in containers** | Docker Compose runs Postgres, a one-off migration job and the web app. No Vercel, Neon, R2, Inngest or Resend in the MVP. |
| | Sign-in is **email + password** (no email service, so no magic links). Google / GitHub sign-in comes with hosting. |
| | The app listens on `127.0.0.1` only, so nothing is reachable from your network. Sign-up can be closed with `ALLOW_SIGNUP=false` once your account exists. |
| | Backups are a `pg_dump` script writing to `./backups/`. |

## 3. Scope

### In the MVP

| ID | Use case | MVP notes |
|---|---|---|
| PLT-01 | Sign up / sign in | Email + password via Better Auth. Sessions in Postgres. |
| PLT-02 | Settings | Timezone, base currency, week start day. Language fixed to English. |
| PLT-03 | Today dashboard | Quick-log, streaks, active milestones, income this month. |
| PLT-04 | Hide amounts | One toggle in the header; blurs every money amount. Remembered per user. |
| TRK-01 | Create trackers | Name, category, unit, optional daily target, colour. Edit, archive, delete. |
| TRK-02 | Quick-log and backfill | One-tap log of the default amount from Today; full form for any date. |
| TRK-03 | Log details | Quantity, duration (for non-time units), intensity 1–5, note, link. |
| TRK-04 | Heatmap, streaks, totals | Last 26 weeks heatmap; current / longest streak; this week, this month, all time. |
| MIL-01 | Milestone from trackers | Rule types: day count, cumulative, streak, frequency, income total. |
| MIL-02 | Manual milestone | Title, date achieved, evidence link, note. |
| MIL-03 | Progress and projection | Percentage plus projected completion date from the last 30 days. |
| MIL-04 | Achieved timeline | Achieved milestones listed newest first with the date reached. |
| INC-01 | Income sources | Name, type, default currency, active flag. |
| INC-02 | Income entries | Amount, currency, date received, source, net/gross, note. |
| INC-03 | Month and year views | Totals by source and type, 12-month chart, comparison with the previous year. |

### Not in the MVP

| Item | Why / when |
|---|---|
| Multi-currency conversion (INC-04) | Entries keep their own currency; totals are shown **per currency**, with no conversion. Conversion arrives with the exchange-rate job in P4. |
| Income attachments (part of INC-02) | Needs file storage; arrives with credentials (P4), which also needs it. |
| Recurring income, CSV import, checkpoints, timer, reminders | v1 features (P4–P6). |
| Career, credentials, portfolio, resume | P4–P5. |
| Magic link, OAuth, passkeys | Need email and a public URL; arrive with hosting. |
| Turborepo, Biome, Playwright, CI | Added in P6 when there is more than one app to build. `pnpm -r` and Vitest cover the MVP. |

## 4. Architecture

```mermaid
flowchart LR
  B(["Browser on this Mac"]) -->|"http://localhost:3000"| WEB
  subgraph COMPOSE["docker compose project: focuse"]
    WEB["web: Next.js standalone server, node:24-alpine"]
    MIG["migrate: one-off job, runs SQL migrations then exits"]
    DB[("db: postgres:18-alpine")]
    WEB --> DB
    MIG --> DB
  end
  DB --- VOL[("volume: focuse_pgdata")]
```

| Service | Image | Ports | Notes |
|---|---|---|---|
| `db` | `postgres:18-alpine` | `127.0.0.1:5433 → 5432` | Data in the named volume `focuse_pgdata`. Health check with `pg_isready`. Host port 5433 lets you connect with a SQL client and run `pnpm dev` against it. |
| `migrate` | built from `Dockerfile`, target `migrator` | none | Runs Drizzle migrations, then exits. `web` starts only after it succeeds. |
| `web` | built from `Dockerfile`, target `runner` | `127.0.0.1:3000 → 3000` | Next.js `output: "standalone"`; runs as the non-root `node` user. |

**Environment variables** (`.env`, never committed; `.env.example` is):

| Variable | Example | Used by |
|---|---|---|
| `POSTGRES_PASSWORD` | random string | db, migrate, web |
| `BETTER_AUTH_SECRET` | 32+ random bytes, base64 | web |
| `BETTER_AUTH_URL` | `http://localhost:3000` | web |
| `ALLOW_SIGNUP` | `true` then `false` | web |

## 5. Tech versions

Pinned to releases at least two weeks old on 1 December 2026.

| Package | Version | Package | Version |
|---|---|---|---|
| Node.js (containers) | 24 LTS | pnpm | 10.34.9 |
| next | 16.4.6 | react / react-dom | 19.3.1 |
| typescript | 5.9.3 | tailwindcss | 4.3.5 |
| drizzle-orm | 0.45.4 | drizzle-kit | 0.31.11 |
| pg | 8.23.1 | better-auth | 1.7.25 |
| zod | 4.6.7 | tsx (migrations) | 4.23.15 |
| recharts | 3.10.1 | vitest | 5.1.0 |
| PostgreSQL | 18 | lucide-react | 1.73.0 |

## 6. Repository layout (MVP)

```
focuse/
├── apps/web/                      # Next.js app (landing, auth, signed-in app)
│   └── src/
│       ├── app/
│       │   ├── page.tsx           # simple landing → sign in
│       │   ├── (auth)/sign-in, sign-up
│       │   ├── (app)/app/         # today, tracking, milestones, income, settings
│       │   └── api/auth/[...all]/ # Better Auth handler
│       ├── features/              # tracking, milestones, income, settings: actions + queries + components
│       ├── components/            # shared UI
│       └── lib/                   # auth, session, db client
├── packages/
│   ├── core/                      # pure domain logic + Vitest tests (reused by the mobile app later)
│   └── db/                        # Drizzle schema, SQL migrations, migrate script
├── docs/product/                  # development-plan.md, mvp-spec.md
├── scripts/                       # backup.sh, restore.sh
├── Dockerfile                     # stages: deps, build, migrator, runner
├── docker-compose.yml
├── .env.example
└── pnpm-workspace.yaml
```

## 7. Data model

Better Auth owns `user`, `session`, `account` and `verification` (text IDs). All focuse tables use `uuid` IDs generated by Postgres 18's `uuidv7()`, carry `user_id` with `ON DELETE CASCADE`, and have `created_at` / `updated_at`.

| Table | Columns (besides id, user_id, timestamps) |
|---|---|
| `user_settings` | `user_id` (PK), `timezone` (IANA, default `UTC`), `base_currency` (ISO 4217, default `USD`), `week_starts_on` (0 = Sunday, 1 = Monday), `hide_amounts` |
| `trackers` | `name`, `category` (learning · exercise · other), `unit` (minutes · hours · km · reps · pages · sessions · count), `daily_target` (numeric, optional), `default_quantity` (optional), `color`, `archived_at` |
| `activity_logs` | `tracker_id`, `log_date` (local calendar date), `quantity` (numeric 12,2), `duration_min`, `intensity` (1–5), `note`, `link`, `logged_at` (timestamptz) |
| `milestones` | `title`, `description`, `rule_type` (day_count · cumulative · streak · frequency · income_total · manual), `target_value`, `target_unit`, `per_week`, `currency`, `start_date`, `deadline`, `status` (active · achieved · archived), `achieved_on`, `evidence_url`, `visibility` (private, for the portfolio later) |
| `milestone_trackers` | `milestone_id`, `tracker_id` |
| `milestone_income_sources` | `milestone_id`, `income_source_id` |
| `income_sources` | `name`, `type` (salary · freelance · business · dividend · interest · rental · side_project · gift · other), `default_currency`, `is_active`, `note` |
| `income_entries` | `income_source_id`, `amount_minor` (bigint), `currency`, `received_on` (date), `amount_kind` (net · gross), `note` |

Indexes: `activity_logs (user_id, tracker_id, log_date)`, `income_entries (user_id, received_on)`.

## 8. Domain rules (`packages/core`)

All rules are pure functions with unit tests. Dates are handled as `YYYY-MM-DD` strings, so no timezone can shift them after the "today" date is decided.

**Today.** `today = format(now, "yyyy-MM-dd")` in the user's timezone. A log saved from the Today screen uses that date.

**Streaks.** A day counts when its logs for the tracker are non-empty.
- *Current streak*: consecutive days ending today; if today has no log yet, ending yesterday (the streak is still alive until the day ends).
- *Longest streak*: longest run of consecutive days ever.

**Units.** Time units convert between minutes and hours (60 : 1). Other units only compare with the same unit. A cumulative milestone can only link trackers whose unit converts to its target unit.

**Milestone progress.** Only logs on or after `start_date` count.

| Rule | Current value | Achieved when |
|---|---|---|
| `day_count` | distinct dates with a log in any linked tracker | value ≥ target days |
| `cumulative` | sum of quantity, converted to `target_unit` | value ≥ target |
| `streak` | longest streak across linked trackers combined | value ≥ target days |
| `frequency` | weeks (by `week_starts_on`) with ≥ `per_week` logged days | value ≥ target weeks |
| `income_total` | sum of entries from linked sources in `currency` | value ≥ target (major units) |
| `manual` | 0 or 1 | marked done |

`achieved_on` is the first date on which the value reached the target, computed from history, so backfilled logs give the right date.

**Projection.** `rate` = progress gained in the last 30 days ÷ 30. If rate > 0, projected date = today + ceil(remaining ÷ rate) days; otherwise "no recent progress". Streak projection = today + (target − current streak) when the streak is alive.

**Money.** Amounts are integers in minor units. The number of minor digits comes from `Intl.NumberFormat` for that currency (USD 2, JPY 0, VND 0). Parsing "1,234.5" for USD gives `123450`. No floating point in sums.

## 9. Screens and acceptance criteria

| Screen | Route | Acceptance criteria |
|---|---|---|
| Landing | `/` | Shows what focuse is and links to sign in. Signed-in users are sent to `/app`. |
| Sign up / in | `/sign-up`, `/sign-in` | Creates the account and its default settings. Wrong password shows a clear error. `/sign-up` shows "closed" when `ALLOW_SIGNUP=false`. Signed-out users opening `/app/*` land on `/sign-in`. |
| Today | `/app` | Lists active trackers with today's total and current streak. "+ Log" adds the default amount in one click and the total updates. Shows active milestones with progress bars and the income total for this month per currency. |
| Trackers | `/app/tracking` | Create, edit, archive and delete trackers. Each row shows this week's total and the current streak. |
| Tracker detail | `/app/tracking/[id]` | 26-week heatmap, current and longest streak, totals (this week, this month, all time), log list with edit and delete, form to log any date. |
| Milestones | `/app/milestones` | Active milestones with value, target, percentage and projection. Achieved milestones as a timeline. Create form adapts to the rule type. Manual milestones can be marked done. |
| Income | `/app/income` | Month view (entries, total per currency, by source, by type) with previous / next month. Year view with a 12-month chart for the base currency and the same total for the previous year. Add, edit and delete entries. |
| Income sources | `/app/income/sources` | Create, edit, deactivate sources. |
| Settings | `/app/settings` | Change timezone, base currency, week start, display name. Account email shown. |

Every money amount is blurred when "Hide amounts" is on.

## 10. Running it

```bash
cp .env.example .env            # then set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up -d --build    # builds and starts db, migrate, web
open http://localhost:3000

docker compose logs -f web      # follow logs
docker compose down             # stop (data stays in the volume)
./scripts/backup.sh             # writes backups/focuse-YYYYMMDD-HHMMSS.sql.gz
./scripts/restore.sh backups/<file>.sql.gz
```

Development with hot reload (Postgres still in its container):

```bash
docker compose up -d db
pnpm install
pnpm db:migrate
pnpm dev                        # http://localhost:3000
pnpm test                       # Vitest on packages/core
pnpm typecheck
```

## 11. Build plan

| Step | Content | Status |
|---|---|---|
| M0 | Repo, workspace, Docker Compose, Postgres, Drizzle schema and first migration | ✅ |
| M1 | Better Auth email + password, settings, app shell, route protection | ✅ |
| M2 | `packages/core`: dates, streaks, units, money, milestone rules, projection + tests | ✅ |
| M3 | Trackers, logs, tracker detail with heatmap, Today quick-log | ✅ |
| M4 | Milestones: create, progress, projection, achieved timeline | ✅ |
| M5 | Income: sources, entries, month and year views, hide amounts | ✅ |
| M6 | Containerized build verified end to end; backup and restore scripts | ✅ |

## 12. Verification

Run on 1 December 2026 against the containers (`docker compose up -d --build`):

| Check | Result |
|---|---|
| Unit tests (`pnpm test`, Vitest on `packages/core`) | 25 passed: dates and timezones, streaks, money parsing per currency, all six milestone rules, projections, deadlines |
| Typecheck (`pnpm typecheck`) | clean in all three packages |
| Container stack | `db` and `web` healthy, `migrate` exited 0, app on `127.0.0.1:3000` only |
| Browser run (Playwright, headless Chromium, made-up test account) | 36 checks passed, no console errors: sign-up and sign-in, route protection, settings, trackers, quick-log, backfill, streaks and totals, log delete, all milestone flows including automatic "achieved" with the right date, income sources and entries in USD and VND, invalid amount message, year chart, hide amounts, no horizontal scroll at 390 px, sign-out |
| Backup / restore | `scripts/backup.sh` and `scripts/restore.sh` round-trip verified |

The test account was deleted afterwards, so the database starts empty.

## 13. Notes from the build

- **Dates use `Intl` only.** `date-fns` turned out to be unnecessary: "today" comes from `Intl.DateTimeFormat` in the user's timezone and everything else is string arithmetic in `packages/core/src/dates.ts`.
- **Legacy timezone names.** Browsers and Node report some zones by their older IANA names (Ho Chi Minh City is `Asia/Saigon`, Kolkata is `Asia/Calcutta`). Both names are valid and behave identically.
- **Milestones can be created, archived, reopened and deleted, but not edited.** To change a target, create a new milestone. Editing is a small v1 addition.
- **Achieved is sticky.** Once a milestone is reached it stays achieved even if logs are later deleted. Reopen it to recompute.
