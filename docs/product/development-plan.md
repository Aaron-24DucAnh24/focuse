# focuse — Development Plan

> Draft v0.2 · 1 December 2026 · Reviewed
>
> **Review decisions (1 Dec 2026):** (1) A native mobile app will follow once the web app works well. (2) The MVP runs locally on this machine, with every service containerized and served by Docker Compose. Details: [mvp-spec.md](mvp-spec.md).

One place for your personal growth record: the income you earn, the learning and exercise you do every day, the milestones those days add up to, and the resume, credentials and portfolio that show it to others. It is built for one user first, and designed so it can become a commercial product without a rewrite.

## Key decisions

| Topic | Decision |
|---|---|
| Product surfaces | Landing site, web app (installable PWA), public portfolio pages |
| Core stack | TypeScript · Next.js · PostgreSQL · Drizzle ORM |
| Repository | One git repo rooted at `focuse/`, pnpm + Turborepo workspaces |
| Hosting | **MVP:** Docker Compose on this machine (web + Postgres containers). **Later:** containers move to a server or managed hosting (Vercel + Neon + Cloudflare R2) |
| MVP for daily use | ≈ 9 weeks part-time: tracking, milestones, income |
| Personal v1 complete | ≈ 18 weeks: adds career, credentials, portfolio, resume |

## Contents

1. [Vision & principles](#1-vision--principles)
2. [Users & roles](#2-users--roles)
3. [Product modules](#3-product-modules)
4. [Use cases](#4-use-cases)
5. [Screens & routes](#5-screens--routes)
6. [System components](#6-system-components)
7. [Tech stack](#7-tech-stack)
8. [Repository layout](#8-repository-layout)
9. [Data model](#9-data-model)
10. [Quality attributes](#10-quality-attributes)
11. [Testing & delivery](#11-testing--delivery)
12. [Roadmap](#12-roadmap)
13. [Path to commercial](#13-path-to-commercial)
14. [Risks](#14-risks)
15. [Open questions](#15-open-questions)

---

## 1. Vision & principles

**Private progress, public proof.**

Today this information is spread across spreadsheets, habit apps, banking apps, LinkedIn and folders of PDF certificates. None of them talk to each other. focuse keeps it together and links it: the hours you log become a milestone, the milestone becomes a line on your portfolio, and the certificate you earn along the way sits next to it.

The product has two halves:

- The **private half** (income, daily logs, personal goals) is for you only.
- The **public half** (profile, resume, credentials, portfolio, chosen milestones) is what you share.

Every record knows which half it belongs to.

### Principles

| Principle | What it means |
|---|---|
| **Logging takes under 10 seconds** | If recording today's 45 minutes of English is slow, the habit dies and every other feature loses its data. Quick-log is the most important screen in the app. |
| **Private by default** | Every new record starts private. Income records have no public option at all; the schema does not allow it. |
| **Multi-user from the first migration** | Every table carries `user_id` and every query is scoped to it, even while you are the only user. This makes going commercial a feature project instead of a rewrite. |
| **Your data stays portable** | Full JSON/CSV export from v1. Standard Postgres and S3-compatible storage, no proprietary backend to escape from. |
| **Boring, well-supported tools** | One language end to end. Managed services with free tiers, so running cost stays near zero while you are the only user. |

---

## 2. Users & roles

| Role | Who | Can do | From |
|---|---|---|---|
| **Owner** | You; later every account holder | Create, edit, delete and export all of their own data; publish selected items | MVP |
| **Visitor** | Recruiter, client, friend, anyone with a link | View a public portfolio, an unlisted resume link, or a shared milestone card. No account needed | v1 |
| **Subscriber** | Paying user | Everything an owner can, plus plan features such as custom domain and extra templates | Later |
| **Operator** | You, running the business | Look up accounts, manage plans and refunds, handle abuse reports on public pages. Never reads private records | Later |

---

## 3. Product modules

Six modules on one shared platform.

| Module | Purpose | Key objects |
|---|---|---|
| **Tracking** — daily learning & exercise | Trackers you define (English, running, gym, reading) and the daily logs against them. Streaks, heatmaps, weekly totals. | Tracker, ActivityLog |
| **Milestones** — personal milestones | Long goals computed from your logs (150 days of exercise, 10,000 hours of English), plus one-off achievements. | Milestone, Checkpoint |
| **Income** — all income streams | Salary, freelance, dividends, rent, side projects. Multi-currency, monthly and yearly views, recurring entries. | IncomeSource, IncomeEntry |
| **Career** — experience & resume | A structured career history you write once, then assemble into several tailored resumes exported as PDF or shared by link. | Experience, Education, Skill, Resume |
| **Credentials** — certificates, courses, awards | Issuer, dates, credential ID, verification link and the file itself, shown as a wall you can filter by skill. | Credential, Media |
| **Portfolio** — public portfolio | Your page at `/u/your-handle`: profile, projects, chosen credentials and milestones, ready to share. | Profile, Project, Visibility |

**Platform** sits under all six: sign-in, settings (base currency, timezone, language), the Today dashboard, search, export and, later, billing.

---

## 4. Use cases

Every use case has an ID for tickets and commits, and a release target:

- **MVP** — needed to use focuse daily
- **v1** — complete personal version
- **Later** — commercial or nice-to-have

### Platform — account, settings, home screen

| ID | Use case | Target |
|---|---|---|
| PLT-01 | Sign up and sign in with an email magic link or Google / GitHub; passkeys later | MVP |
| PLT-02 | Set base currency, timezone, week start day and language | MVP |
| PLT-03 | Open the **Today** dashboard: quick-log buttons, current streaks, milestone progress, income this month | MVP |
| PLT-04 | Hide all money amounts with one toggle when working in public | MVP |
| PLT-05 | Search everything and jump anywhere with a command palette (⌘K) | v1 |
| PLT-06 | Install as a PWA; quick-logs made offline sync when back online | v1 |
| PLT-07 | Export all data as JSON and CSV; delete the account and all files | v1 |
| PLT-08 | Choose a plan, pay, manage the subscription | Later |

### Tracking — daily learning and exercise logs

| ID | Use case | Target |
|---|---|---|
| TRK-01 | Create a tracker with name, category (learning, exercise, other), unit (minutes, hours, km, reps, pages, sessions), optional daily or weekly target, colour and icon | MVP |
| TRK-02 | Log today in at most three taps from the Today screen; backfill any past day | MVP |
| TRK-03 | Add detail to a log: quantity, duration, note, intensity (1–5), link (a course lesson, a Strava run) | MVP |
| TRK-04 | See a calendar heatmap, current and longest streak, weekly and monthly totals per tracker | MVP |
| TRK-05 | Start and stop a session timer that writes the log for you | v1 |
| TRK-06 | Get a reminder (email, then push) if a tracker has no log by a chosen time | v1 |
| TRK-07 | Start from templates such as "English study", "Running", "Gym" | v1 |
| TRK-08 | Import activity from Strava, Apple Health / Health Connect, GitHub | Later |

### Milestones — long goals computed from logs, plus one-off achievements

| ID | Use case | Target |
|---|---|---|
| MIL-01 | Create a milestone linked to one or more trackers, using one of the rule types below | MVP |
| MIL-02 | Record a manual milestone ("Passed IELTS 7.5") with a date and evidence, optionally linked to a credential | MVP |
| MIL-03 | See progress, percentage and a projected completion date based on the last 30 days | MVP |
| MIL-04 | Browse a timeline of achieved milestones | MVP |
| MIL-05 | Get automatic checkpoints (10 / 25 / 50 / 75 / 100 %) with a celebration on reach | v1 |
| MIL-06 | Pause, archive or restart a milestone without losing history | v1 |
| MIL-07 | Share a milestone as an image card, or pin it to the portfolio | v1 |

**Milestone rule types**

| Rule type | Example | How progress is computed |
|---|---|---|
| Day count | 150 days of exercise | Distinct local dates with at least one log in the linked trackers |
| Cumulative total | 10,000 hours of English | Sum of logged quantity, converted to the milestone's unit (minutes → hours) |
| Streak | 60-day reading streak | Longest run of consecutive local dates with a log |
| Frequency | 3 gym sessions a week for 12 weeks | Number of weeks (by your week start day) that met the target |
| Income total | First 10,000 USD from freelance | Sum of entries from chosen income sources, in base currency |
| Manual | Passed IELTS 7.5 | Marked done by you, with date and evidence |

> **Projections should be honest.** From zero, 10,000 hours at 1.5 hours a day takes about 18¼ years; at 3 hours a day, about 9 years. The app shows this plainly and suggests nearer checkpoints (100 h, 500 h, 1,000 h) so the goal stays motivating.

### Income — all income types, always private

| ID | Use case | Target |
|---|---|---|
| INC-01 | Define income sources with a type: salary, freelance, business, dividend, interest, rental, side project, gift, other | MVP |
| INC-02 | Record an entry: amount, currency, date received, source, gross or net, tags, note, attachment (payslip, invoice) | MVP |
| INC-03 | View by month and year: total, by source, by type, trend chart, year-on-year comparison | MVP |
| INC-04 | Mix currencies; totals convert to base currency at the rate on the date received | v1 |
| INC-05 | Set recurring entries (monthly salary) that appear as "expected" until you confirm the real amount | v1 |
| INC-06 | Import entries from CSV (bank or spreadsheet) and export them | v1 |
| INC-07 | Set yearly income goals per source (feeds the Income-total milestone) | Later |

### Career — structured history, assembled into resumes

| ID | Use case | Target |
|---|---|---|
| CAR-01 | Add work experience: company, title, employment type, location, start and end, description, achievement bullets, skills used | v1 |
| CAR-02 | Add education, skills (with level), languages (with level or test score), volunteering | v1 |
| CAR-03 | Create several resumes ("Backend role", "Freelance"), pick and order items, override wording per resume | v1 |
| CAR-04 | Export a resume to PDF using an ATS-friendly template; more templates later | v1 |
| CAR-05 | Share a resume by link: public, unlisted, or password protected, with an expiry date | v1 |
| CAR-06 | Import history from a LinkedIn data export (ZIP of CSV files) | Later |
| CAR-07 | AI assist: tailor a resume to a pasted job description, tighten bullet points | Later |

### Credentials — certificates, courses, awards, licences

| ID | Use case | Target |
|---|---|---|
| CRD-01 | Add a credential: type (certificate, course, award, licence, publication), title, issuer, issue and expiry date, credential ID, verification URL, skills | v1 |
| CRD-02 | Upload the certificate file (PDF or image); a thumbnail is generated | v1 |
| CRD-03 | Browse credentials as a wall, filter by type, issuer or skill | v1 |
| CRD-04 | Get reminded before a credential expires | Later |

### Portfolio — the public page you share

| ID | Use case | Target |
|---|---|---|
| POR-01 | Claim a handle and publish a profile at `/u/handle`: photo, headline, bio, location, contact links | v1 |
| POR-02 | Choose which sections and which individual items are public, unlisted or private | v1 |
| POR-03 | Write project case studies: cover image, gallery, role, tools, outcome, links | v1 |
| POR-04 | Show selected milestones and live stats ("212-day running streak") on the portfolio | v1 |
| POR-05 | Preview before publishing; set theme, SEO title and social share image | v1 |
| POR-06 | Share by copied link or QR code | v1 |
| POR-07 | See visit counts and referrers, without cookies | Later |
| POR-08 | Use a custom domain (yourname.dev) | Later |

---

## 5. Screens & routes

### Today dashboard (wireframe, example data)

```
┌───────────────────────────────────────────────────────────────────────┐
│ Today · Tuesday 1 December                              [Example data] │
├──────────────────────────────────────┬────────────────────────────────┤
│ QUICK LOG                            │ MILESTONES                     │
│ English study   45 min   [Logged]    │ 150 days of exercise  42/150 d │
│ Running         — km     [+ Log]     │ ███████░░░░░░░░░░░░░░░░   28%  │
│ Gym             — session[+ Log]     │ 10,000 h of English   1,236 h  │
│ Reading         20 pages [Logged]    │ ███░░░░░░░░░░░░░░░░░░░░   12%  │
│                                      │ 30-day reading streak   19 d   │
│ EXERCISE · LAST 14 DAYS              │ ███████████████░░░░░░░░   63%  │
│ ▓█░▒▓██ ▒▓░█▓█▒                      │                                │
│                                      │ INCOME · DECEMBER              │
│                                      │ 2,450.00 USD                   │
│                                      │ 3 sources · salary due 25th    │
└──────────────────────────────────────┴────────────────────────────────┘
```

### Routes

| Route | Screen | Module | Target |
|---|---|---|---|
| `/` | Landing page: hero, how it works, sample portfolio, FAQ, waitlist sign-up | Site | v1 |
| `/pricing`, `/changelog`, `/privacy`, `/terms` | Marketing and legal pages | Site | Later |
| `/sign-in`, `/sign-up` | Authentication | Platform | MVP |
| `/app` | Today dashboard | Platform | MVP |
| `/app/tracking/[id]` | Tracker list, tracker detail with heatmap and log history | Tracking | MVP |
| `/app/milestones` | Active milestones, timeline of achieved ones, create wizard | Milestones | MVP |
| `/app/income` | Month view, year view, sources, entry form, import | Income | MVP |
| `/app/career` | Experience, education, skills, languages editor | Career | v1 |
| `/app/resumes/[id]` | Resume builder with live PDF preview | Career | v1 |
| `/app/credentials` | Credential wall and editor | Credentials | v1 |
| `/app/portfolio` | Portfolio editor: sections, projects, visibility, theme, preview | Portfolio | v1 |
| `/app/settings` | Profile, currency, timezone, export, delete account, later billing | Platform | MVP |
| `/u/[handle]` | Public portfolio (with project pages under it) | Portfolio | v1 |
| `/r/[token]` | Shared resume (unlisted or password protected) | Career | v1 |
| `/admin` | Operator console | Business | Later |

---

## 6. System components

**One deployable app, a few managed services.** The landing site, the app and the public portfolio are route groups inside one Next.js application. That keeps deployment, auth and the design system shared, which suits a solo developer. A native mobile app joins later and talks to the same API.

```mermaid
flowchart LR
  V(["Visitor"]) --> L["Landing site"]
  V --> P["Public portfolio and shared resumes"]
  O(["You, the owner"]) --> W["Web app and PWA"]
  O -. later .-> M["Mobile app, Expo"]
  subgraph NEXT["Next.js app on Vercel"]
    L
    P
    W
    A["Server actions and REST API"]
  end
  W --> A
  P --> A
  M -. later .-> A
  A --> DB[("PostgreSQL on Neon")]
  A --> S3[("Cloudflare R2 files")]
  A --> J["Background jobs, Inngest"]
  J --> DB
  J --> EM["Email, Resend"]
  J --> FX["Exchange-rate API"]
  J --> PDF["Resume PDF renderer"]
  PDF --> S3
```

| Component | Responsibility | Notes |
|---|---|---|
| **Landing site** (`app/(marketing)`) | Explain focuse, show a sample portfolio, collect waitlist emails; later pricing, changelog, legal pages | Statically rendered for speed and SEO. A simple version with a waitlist can go live early to start collecting interest. |
| **Web app** (`app/(app)/app`) | Everything behind sign-in: Today, tracking, milestones, income, career, credentials, portfolio editor, settings | Server Components for reads; server actions for writes; optimistic updates on quick-log. Installable as a PWA. |
| **Public portfolio** (`app/u/[handle]`) | Render published profile, projects, credentials, milestones; shared resume links; social share images | Cached and revalidated whenever you publish a change. Only reads rows marked public or unlisted. |
| **API layer** (`packages/core`) | Domain logic and data access shared by server actions and a versioned REST API (`/api/v1`) for the future mobile app and webhooks | All input checked with Zod. Every query goes through one data-access layer that always filters by `user_id`. |
| **Background jobs** (`packages/jobs`) | Daily exchange rates, recurring income, log reminders, milestone checkpoint checks, weekly summary email, PDF rendering, data export | Inngest gives cron, retries and a dashboard without running your own queue. |
| **Database** | All structured data | PostgreSQL on Neon. Branch per pull request for preview environments; point-in-time restore. |
| **File storage** | Avatars, certificate files, project media, generated PDFs and exports | Cloudflare R2 (S3 API, no egress fees). Browser uploads directly with short-lived signed URLs. |
| **Email** | Sign-in links, reminders, weekly digest, billing emails | Resend with React Email templates kept in the repo. |
| **Mobile app** (later) | Quick-log, timer, Today, notifications | Expo / React Native, reusing `packages/core` types and the REST API. Confirmed: built once the web app works well. |
| **Operator console** (later) | Accounts, plans, abuse reports on public pages | A role-gated route group in the same app. |

---

## 7. Tech stack

TypeScript end to end, so types, validation and domain logic are shared between the web app, the API, jobs and a future mobile app.

| Layer | Choice | Why | Alternative |
|---|---|---|---|
| Language | **TypeScript** (strict) | One language for UI, server, jobs and mobile | — |
| Monorepo | **pnpm workspaces + Turborepo** | One git repo, cached builds, room for a mobile app later | Nx |
| Web framework | **Next.js** (App Router) | Landing, app, public pages and API in one deployable; static and cached rendering for public pages | Remix / React Router, SvelteKit |
| UI | **Tailwind CSS + shadcn/ui** (Radix), Lucide icons | Accessible components you own as source code; fast to build forms and tables | Mantine |
| Forms & validation | **React Hook Form + Zod** | The same Zod schema validates on the client, the server and the REST API | Conform |
| Client data | **TanStack Query** where needed | Optimistic quick-log and offline queue; most pages just use Server Components | SWR |
| Charts | **Recharts** + a custom heatmap | Income trends, totals; the heatmap is simple enough to own | visx, ECharts |
| Database | **PostgreSQL** (Neon) | Relational data with strong date and money types; branching for previews; generous free tier | Supabase |
| ORM & migrations | **Drizzle ORM + drizzle-kit** | SQL-shaped, typed, light; plain SQL migrations kept in git | Prisma |
| Auth | **Better Auth** | Open source, data stays in your Postgres, magic link + OAuth + passkeys, no per-user fees when you go commercial | Auth.js, Clerk (faster start, paid at scale) |
| Dates & money | **date-fns + date-fns-tz**, **Dinero.js** | Timezone-safe "local day" logic for streaks; integer money arithmetic | Temporal API when widely available |
| i18n | **next-intl** | Translated UI plus locale-aware numbers, currencies and dates | — |
| Files | **Cloudflare R2** | S3-compatible, no egress fees for public portfolio media | AWS S3, Supabase Storage |
| Jobs & cron | **Inngest** | Scheduled and event-driven functions with retries, works on serverless | Trigger.dev, pg-boss on a VPS |
| Email | **Resend + React Email** | Templates are React components in the repo | Postmark |
| Resume PDF | **@react-pdf/renderer** | Resume templates as React components; renders on the server without a headless browser | Playwright print-to-PDF |
| Payments (later) | **Stripe Billing**, or **Paddle / Lemon Squeezy** | Paddle and Lemon Squeezy act as merchant of record and handle sales tax; useful if Stripe is not available in your country | — |
| Observability | **Sentry**, **PostHog** | Errors and performance; product analytics and feature flags (cookieless on public pages) | Plausible for public-page stats |
| Testing | **Vitest**, Testing Library, **Playwright** | Fast unit tests for domain logic; end-to-end tests for key flows | — |
| Code quality | **Biome** (or ESLint + Prettier), Husky + lint-staged | Format and lint on commit | — |
| CI/CD & hosting | **GitHub Actions**, **Vercel** | Preview deploy per pull request; production on merge to `main` | Docker on a VPS with Coolify for a flat monthly cost |
| Mobile (later) | **Expo** (React Native) | Shares TypeScript types and API client with the web app | Stay PWA-only |

> **Running cost while you are the only user** should be close to zero on free tiers (Vercel Hobby, Neon, R2, Resend, Sentry, PostHog, Inngest). Check each provider's current limits before relying on them. Vercel Hobby is for non-commercial use, so plan to move to Vercel Pro (or a VPS) when you start charging.

---

## 8. Repository layout

The current folder becomes the repository root. Apps are things you deploy; packages are shared code. Each product module gets a folder under `features/` so module code stays together.

```
focuse/
├── apps/
│   ├── web/                       # Next.js: landing, app, public portfolio, API
│   │   ├── app/
│   │   │   ├── (marketing)/       # /, /pricing, /changelog, /privacy, /terms
│   │   │   ├── (auth)/            # /sign-in, /sign-up, /verify
│   │   │   ├── (app)/app/         # signed-in app: today, tracking, milestones, income,
│   │   │   │                      #   career, resumes, credentials, portfolio, settings
│   │   │   ├── u/[handle]/        # public portfolio and project pages
│   │   │   ├── r/[token]/         # shared resume
│   │   │   └── api/               # /api/v1 REST, auth, uploads, webhooks, inngest
│   │   ├── features/              # one folder per module: components, actions, queries
│   │   │   ├── tracking/  milestones/  income/
│   │   │   └── career/  credentials/  portfolio/
│   │   ├── messages/              # i18n strings
│   │   └── e2e/                   # Playwright tests
│   └── mobile/                    # later: Expo app
├── packages/
│   ├── core/                      # domain logic: streaks, milestone rules, money, Zod schemas
│   ├── db/                        # Drizzle schema, migrations, seed with fake data
│   ├── ui/                        # design system on shadcn/ui, design tokens
│   ├── resume-pdf/                # resume templates for @react-pdf/renderer
│   ├── jobs/                      # Inngest functions
│   ├── email/                     # React Email templates
│   └── config/                    # shared tsconfig, lint and Tailwind presets
├── docs/
│   ├── adr/                       # architecture decision records, one per decision
│   └── product/                   # this plan, use cases, release notes
├── .github/workflows/             # CI: typecheck, lint, test, build, e2e
├── docker-compose.yml             # local Postgres + MinIO (S3) + Inngest dev server
├── .env.example
├── turbo.json
├── pnpm-workspace.yaml
├── CLAUDE.md                      # conventions for AI-assisted development
└── README.md
```

---

## 9. Data model

Simplified. Every table also has `id` (UUIDv7), `user_id`, `created_at`, `updated_at` and, where it can be undone, `deleted_at`.

```mermaid
erDiagram
  USER ||--|| PROFILE : has
  USER ||--o{ TRACKER : defines
  TRACKER ||--o{ ACTIVITY_LOG : records
  USER ||--o{ MILESTONE : sets
  MILESTONE }o--o{ TRACKER : "measured by"
  MILESTONE }o--o{ INCOME_SOURCE : "measured by"
  USER ||--o{ INCOME_SOURCE : owns
  INCOME_SOURCE ||--o{ INCOME_ENTRY : receives
  USER ||--o{ EXPERIENCE : has
  USER ||--o{ EDUCATION : has
  USER ||--o{ SKILL : has
  USER ||--o{ CREDENTIAL : earned
  USER ||--o{ PROJECT : showcases
  USER ||--o{ RESUME : builds
  RESUME ||--o{ RESUME_ITEM : includes
  USER ||--o{ MEDIA : uploads
  PROFILE {
    string handle
    string headline
    string visibility
  }
  TRACKER {
    string name
    string category
    string unit
    int daily_target
  }
  ACTIVITY_LOG {
    date log_date
    numeric quantity
    int duration_min
    int intensity
    timestamptz logged_at
  }
  MILESTONE {
    string rule_type
    numeric target_value
    date start_date
    date achieved_on
    string visibility
  }
  INCOME_ENTRY {
    bigint amount_minor
    string currency
    numeric fx_rate_to_base
    date received_on
    bool is_expected
  }
  CREDENTIAL {
    string kind
    string issuer
    date issued_on
    date expires_on
    string verify_url
    string visibility
  }
```

### Modelling rules

- **Money is never a float.** Store `amount_minor` as an integer in the currency's smallest unit, with an ISO 4217 code. Currencies differ: USD has 2 decimal places, JPY and VND have 0. Lock the exchange rate to base currency on the date received so old totals never change.
- **A "day" is your local day.** Logs store `log_date` (your calendar date) as well as the exact timestamp. Streaks and day counts use `log_date` in your timezone, so a run at 23:30 does not count as tomorrow in UTC. This is where most habit apps get streaks wrong.
- **Visibility is a column, not a guess.** Profile items carry `private | unlisted | public`, default `private`. Income tables have no visibility column, and public pages read through a separate query layer that can only see published rows.
- **Derived numbers are cached, not trusted.** Streaks, totals and milestone progress are computed by pure functions in `packages/core`, stored in a small stats table on every write, and fully recomputed nightly as a safety net.
- **Resumes reference, then override.** A resume item points at an experience or skill and may override its text. Editing your history updates every resume unless you chose different wording for that one.
- **Handles are permanent-ish.** Handles are unique and case-insensitive. When one changes, keep the old handle as a redirect for 90 days so shared links do not break.

---

## 10. Quality attributes

| Area | Requirement |
|---|---|
| **Security** | Every read and write goes through a data-access layer that requires the signed-in user's ID; Postgres row-level security added as a second line before going commercial. Rate limits on auth and public endpoints. Uploads use signed URLs with type and size limits. Secrets only in environment variables, never in git. |
| **Privacy** | Income and logs are private by design. No third-party tracking scripts inside the signed-in app; public pages use cookieless analytics. The operator console never shows private records. Account deletion removes database rows and stored files. |
| **Performance** | Today screen interactive in under 1 s on a mid-range phone over 4G. Quick-log feels instant (optimistic update). Public portfolio served from cache; Lighthouse score above 90. |
| **Accessibility** | WCAG 2.2 AA: keyboard navigation, visible focus, labelled form fields, charts with a table or text alternative, colour never the only signal. |
| **Internationalisation** | All UI text in message files from day one, English first. Numbers, currencies and dates formatted by locale. Week start day configurable. |
| **Reliability** | Point-in-time database restore (Neon), nightly logical backup to R2, export available to the user at any time. Uptime check on landing, app and a public portfolio page. |
| **Observability** | Sentry for errors and slow requests, structured server logs, Inngest dashboard for job failures, alert emails on repeated failures. |

---

## 11. Testing & delivery

- **Unit tests (most value).** Vitest on `packages/core`: streaks across timezones and DST changes, every milestone rule type, money rounding and conversion, recurring income generation. These are pure functions, so tests are fast and thorough.
- **Integration tests.** Data-access layer against a real Postgres in Docker, including a test that one user can never read another user's rows.
- **End-to-end tests.** Playwright on the flows that must never break: sign in, quick-log, create a milestone and see progress, add income, publish a portfolio, export a resume PDF.
- **Environments.**
  - *Local*: Docker Compose with Postgres, MinIO and the Inngest dev server, seeded with fake data.
  - *Preview*: Vercel deploy plus a Neon database branch for each pull request.
  - *Production*: deploys on merge to `main`.
- **CI pipeline.** On every pull request: install, typecheck, lint, unit and integration tests, build, then Playwright against the preview URL. Migrations run automatically before production deploys.
- **Working conventions.** Short-lived branches off `main`, Conventional Commits that reference use-case IDs (`feat(TRK-02): quick log`), one ADR per significant decision, and a `CLAUDE.md` describing structure and rules for AI-assisted work.

---

## 12. Roadmap

**From empty folder to daily use in about 9 weeks.** Estimates assume roughly 10–12 hours a week of part-time work. Modules are ordered by how soon they pay back in daily use: tracking and milestones first, because their value grows with every day of data.

```
Week                      1   3   5   7   9   11  13  15  17  19  21  23
P0 Foundation             ████
P1 Tracking + Today           ██████
P2 Milestones                       ████
P3 Income                               ████
                                           ▲ MVP (W9)
P4 Career + credentials                     ██████
P5 Portfolio + resume                             ████████
P6 Polish + PWA                                           ████
                                                             ▲ v1 (W18)
P7 Commercial readiness                                       ████████████
                                                                         ▲ Beta (W24)
```

| Phase | Weeks | Module |
|---|---|---|
| P0 Foundation | 1–2 | Platform |
| P1 Tracking + Today | 3–5 | Tracking |
| P2 Milestones | 6–7 | Milestones |
| P3 Income | 8–9 | Income — **MVP gate** |
| P4 Career + credentials | 10–12 | Career, Credentials |
| P5 Portfolio + resume | 13–16 | Portfolio, Career |
| P6 Polish + PWA | 17–18 | Platform — **v1 gate** |
| P7 Commercial readiness | 19–24 | Business — **Beta gate** |

### P0 · Foundation (weeks 1–2)

- `git init` in `focuse/`, pnpm + Turborepo workspace, TypeScript strict, Biome, Husky
- Next.js app with route groups; `packages/ui` with tokens and base components; light and dark theme
- Docker Compose for local Postgres and MinIO; Drizzle schema for users and profiles; first migration and seed script
- Better Auth with magic link and Google / GitHub; settings page (currency, timezone, week start)
- GitHub Actions CI; Vercel + Neon preview per pull request; Sentry; `CLAUDE.md` and first ADRs

**Done when** you can sign in on the deployed preview and change your settings, and CI is green.

### P1 · Tracking + Today (weeks 3–5)

- Trackers CRUD with units and targets (TRK-01); quick-log and backfill (TRK-02, TRK-03)
- Streak and totals engine in `packages/core` with timezone tests
- Tracker detail page with heatmap and history (TRK-04); Today dashboard first version (PLT-03)

**Done when** you have stopped using any other app or sheet for logging learning and exercise.

### P2 · Milestones (weeks 6–7)

- Rule engine for day count, cumulative, streak and frequency; manual milestones (MIL-01, MIL-02)
- Progress and projection (MIL-03); achieved timeline (MIL-04); milestones on Today
- Backfill: import historic data from your existing sheets via CSV so milestones start from real totals

**Done when** "150 days of exercise" and "10,000 h of English" show correct progress from your real history.

### P3 · Income (weeks 8–9)

- Sources and entries (INC-01, INC-02); month and year views with charts (INC-03)
- Hide-amounts toggle (PLT-04); income card on Today

**MVP gate:** you have used focuse every day for two weeks, and this year's income is entered.

### P4 · Career + credentials (weeks 10–12)

- Experience, education, skills, languages (CAR-01, CAR-02)
- Credentials with file upload to R2 and thumbnails, credential wall (CRD-01 to CRD-03)
- Multi-currency with daily exchange-rate job (INC-04); recurring income (INC-05)

**Done when** your full work history and every certificate you hold are in focuse.

### P5 · Portfolio + resume (weeks 13–16)

- Handle, public profile, per-item visibility, projects, pinned milestones (POR-01 to POR-06)
- Resume builder with versions and overrides, one ATS-friendly PDF template, share links (CAR-03 to CAR-05)
- Social share images for portfolio and milestone cards (MIL-07)

**Done when** you have sent your portfolio link and a PDF resume to someone real.

### P6 · Polish + PWA (weeks 17–18)

- PWA install and offline quick-log (PLT-06); session timer (TRK-05); reminders (TRK-06)
- Command palette (PLT-05); full export and account deletion (PLT-07); CSV import for income (INC-06)
- Accessibility and performance pass; fix everything that annoyed you in daily use

**v1 gate:** every module is in daily or weekly use, with no spreadsheets left.

### P7 · Commercial readiness (weeks 19–24)

- Landing page, pricing, changelog, privacy policy and terms; onboarding flow with templates
- Plans and entitlements, billing integration, plan limits enforced in `packages/core`
- Row-level security, rate limiting, abuse reporting on public pages, operator console
- Invite 10–20 beta users from the waitlist; collect feedback weekly

**Beta gate:** strangers can sign up, use it and pay without your help.

### Beyond the beta (ordered by user demand)

- Expo mobile app, once the web app works well (confirmed in review)
- Integrations: Strava, Apple Health / Health Connect, GitHub, LinkedIn import (TRK-08, CAR-06)
- AI features with Claude: resume tailoring, weekly reflection summary, milestone suggestions (CAR-07)
- Custom domains, portfolio analytics, more resume templates and portfolio themes (POR-07, POR-08)

---

## 13. Path to commercial

The first six phases already make focuse multi-user. Going commercial adds billing, limits, legal pages and support, not a new architecture.

| | Free (hypothesis) | Pro (hypothesis, ~5 USD / month) |
|---|---|---|
| Tracking & milestones | Up to 3 trackers and 3 active milestones | Unlimited |
| Income | One currency | Multi-currency, CSV import |
| Portfolio | `/u/handle` with a small focuse badge | Custom domain, no badge, portfolio analytics |
| Resume | 1 resume, 1 template | Unlimited resumes, all templates |
| Extras | — | AI resume tailoring, integrations |

**Positioning to test:** "Show the work behind your resume." The link between daily effort, milestones and the public portfolio is what habit apps, finance apps and LinkedIn each lack on their own. Income tracking is valuable to you but may be better as a private Pro feature than the headline.

**Prepare early, cheaply:**

- A waitlist on the landing page from P0.
- An `entitlements` check in `packages/core` from P1 (always "unlimited" for now).
- Check that the name *focuse* and its domains and social handles are available before you invest in branding.

---

## 14. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| **Scope creep across six modules** | Nothing gets finished; motivation drops | Strict phase gates; a module starts only after the previous one is in daily use. Ideas go to a backlog, not the current phase. |
| **Logging friction** | You stop logging; milestones lose their data | Quick-log under 10 seconds, PWA on the home screen, reminders, backfill for missed days. |
| **Timezone and date bugs** | Broken streaks feel like a betrayal | Local-date model, heavy unit tests around midnight, DST and travel; nightly recompute. |
| **Money errors** | Wrong totals erode trust | Integer minor units, exchange rate locked per entry, tests for each currency's decimal places. |
| **Leaking private data on public pages** | Serious harm, especially income | Income has no public path in the schema; public pages use a separate read layer; automated tests that request private items through public routes. |
| **Vendor lock-in or free-tier changes** | Surprise cost or migration | Standard Postgres, S3 API and SQL migrations; the whole app can move to Docker on a VPS. |
| **Crowded market** | Hard to win users later | Validate the combined "effort to proof" story with the waitlist and beta before building paid features. |

---

## 15. Open questions

Answers to these may change the plan above.

1. ~~**Is web + PWA enough at first, or do you need a native phone app early?**~~ **Decided:** web first; a native app follows once the web app works well.
2. **Which currencies and which base currency?** This decides whether multi-currency belongs in the MVP or can wait for P4.
3. **Which UI languages?** English is planned first; the i18n set-up allows more languages without code changes.
4. **Do you have existing data to import?** Spreadsheets of past learning hours or income would move the CSV import earlier, into P2.
5. ~~**Managed hosting or your own server?**~~ **Decided for the MVP:** local containers on this machine. Revisit when other people need access.
6. **Should milestones and stats appear on the public portfolio by default?** The plan makes them opt-in per milestone.
7. **Are the Free and Pro limits roughly right for the product you imagine?** They are placeholders to test with beta users, not commitments.

---

**Next step after approval:** Phase 0, week 1. Initialise the repository in `focuse/`, keep this plan in `docs/product/`, and record the stack choices as the first ADRs.
