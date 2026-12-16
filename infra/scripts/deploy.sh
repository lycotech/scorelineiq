#!/usr/bin/env bash
set -euo pipefail

# Run on the VPS to deploy the latest main. Builds images directly from
# source rather than pulling from a registry — there's no CI/CD
# pipeline wired up with registry-push secrets yet (see
# .github/workflows/deploy.yml), so this is the actual deploy path for
# now: git pull, rebuild, restart.

cd "$(dirname "$0")/.."/..

# Older deploys ran `npm install`, which rewrote package-lock.json on this
# host (its npm drops "peer" flags) and then blocked the next pull of a
# lockfile change. Drop any such leftover; the committed lockfile is the
# source of truth.
git checkout -- package-lock.json
git pull origin main

# Job scripts run via host-installed npm (see docker-compose.prod.yml
# for why), so the host's own dependencies need to stay current too.
# `npm ci` installs exactly what package-lock.json says and never
# rewrites it. It runs before the image rebuild so that a lockfile out of
# sync with package.json stops the deploy before anything is changed.
npm ci

# `npm ci` starts from an empty node_modules, so regenerate the Prisma
# client straight away: host cron jobs fail without it, and the image
# rebuild below takes minutes. Generation reads only the schema file (not
# the database), so doing it before `migrate deploy` gives the same client
# — and it must run after every pull, or job scripts keep the old client
# shape and silently reject any new column a migration adds (hit this: a
# job started failing on a field that definitely existed in the DB right
# after a migration).
npx prisma generate --schema packages/db/prisma/schema.prisma

# Caddy's access log lives on the host so it outlives the container (it is
# recreated below on every deploy). Docker would create the directory itself,
# but root-owned and silently; be explicit.
mkdir -p /var/log/scorelineiq/caddy

cd infra
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
# infra/Caddyfile is mounted into the caddy container as a single file. After a
# pull git replaces that file, and the container keeps looking at the old copy,
# so a Caddyfile change would silently not apply (and `caddy reload` would
# re-read the stale file). Recreating caddy each deploy makes it always apply;
# the cost is a second or two of downtime. Certificates live in a volume.
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --force-recreate --no-deps caddy
docker image prune -f
# Every deploy leaves 1-2 GB of build cache behind; unchecked it grew to ~19 GB
# and filled the disk to 82%. Dropping anything older than a day keeps the same
# day's layers warm for the next deploy. Housekeeping must never fail a deploy
# (set -e would skip the migration below), hence `|| true`.
docker builder prune -f --filter until=24h || true

cd ..

# Prisma CLI looks for .env next to schema.prisma (packages/db/prisma/),
# not packages/db/.env where ours actually lives — doesn't pick it up
# automatically, so DATABASE_URL has to be passed explicitly here.
export $(grep -v '^#' apps/web/.env | grep DATABASE_URL)
npx prisma migrate deploy --schema packages/db/prisma/schema.prisma
