# focuse

Personal growth record: daily learning and exercise logs, milestones, and income. A career profile, credentials and portfolio come later.

- Product plan: [docs/product/development-plan.md](docs/product/development-plan.md)
- MVP scope and design: [docs/product/mvp-spec.md](docs/product/mvp-spec.md)

## Run it (Docker)

```bash
cp .env.example .env              # set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up -d --build      # db + migrations + web
open http://localhost:3000        # create your account
```

After creating your account, set `ALLOW_SIGNUP=false` in `.env` and run `docker compose up -d` again.

| Task | Command |
|---|---|
| Logs | `docker compose logs -f web` |
| Stop (data is kept) | `docker compose down` |
| Back up | `./scripts/backup.sh` → `backups/*.sql.gz` |
| Restore | `./scripts/restore.sh backups/<file>.sql.gz` |
| Update after code changes | `docker compose up -d --build` |

## Develop

Requires Node 24+ and pnpm 10 (`npx pnpm@10.34.9` works without installing it).

```bash
docker compose up -d db           # Postgres on 127.0.0.1:5433
pnpm install
DATABASE_URL=postgres://focuse:<POSTGRES_PASSWORD>@127.0.0.1:5433/focuse pnpm db:migrate
pnpm dev                          # needs DATABASE_URL and BETTER_AUTH_SECRET in apps/web/.env.local
pnpm test                         # domain logic tests
pnpm typecheck
pnpm db:generate                  # after changing packages/db/src/schema.ts
```

Stop the `web` container first (`docker compose stop web`) so `pnpm dev` can use port 3000.

## Layout

| Path | Contents |
|---|---|
| `apps/web` | Next.js app: landing, sign-in, Today, tracking, milestones, income, settings |
| `packages/core` | Pure domain logic (dates, streaks, units, money, milestone rules) with tests; reused by the future mobile app |
| `packages/db` | Drizzle schema, SQL migrations, migration runner |
| `scripts` | Backup and restore |
