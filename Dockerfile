# syntax=docker/dockerfile:1
# Stages: base → deps → build → runner (web) and deps → migrator (one-off migrations)

FROM node:24-alpine AS base
RUN npm install -g pnpm@10.34.9 && apk add --no-cache libc6-compat
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1

# Install workspace dependencies from the lockfile only (cached until a manifest changes)
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages packages
COPY apps/web apps/web
# Placeholders so modules can load during `next build`; nothing connects at build time.
ENV DATABASE_URL=postgres://build:build@127.0.0.1:1/build \
    BETTER_AUTH_SECRET=build-time-placeholder-not-used-at-runtime \
    BETTER_AUTH_URL=http://localhost:3000
RUN pnpm --filter @focuse/web build

# Applies SQL migrations, then exits
FROM deps AS migrator
COPY tsconfig.base.json ./
COPY packages/db packages/db
USER node
CMD ["pnpm", "--filter", "@focuse/db", "migrate"]

# Minimal runtime image: Next.js standalone server only
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "apps/web/server.js"]
