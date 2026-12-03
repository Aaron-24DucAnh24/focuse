#!/usr/bin/env sh
# Restores a dump made by backup.sh. Replaces all current data.
set -eu
cd "$(dirname "$0")/.."
file="${1:?Usage: scripts/restore.sh backups/<file>.sql.gz}"
[ -f "$file" ] || { echo "No such file: $file" >&2; exit 1; }
printf "This replaces ALL data in the focuse database with %s. Type 'restore' to continue: " "$file"
read -r answer
[ "$answer" = "restore" ] || { echo "Cancelled"; exit 1; }
docker compose stop web
gunzip -c "$file" | docker compose exec -T db psql -U focuse -d focuse -v ON_ERROR_STOP=1 >/dev/null
docker compose start web
echo "Restored from $file"
