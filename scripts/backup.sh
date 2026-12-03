#!/usr/bin/env sh
# Writes a compressed SQL dump of the focuse database to ./backups/
set -eu
cd "$(dirname "$0")/.."
mkdir -p backups
file="backups/focuse-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose exec -T db pg_dump -U focuse -d focuse --clean --if-exists --no-owner | gzip > "$file"
echo "Backup written to $file"
