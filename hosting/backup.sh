#!/bin/bash
# Copies everything the game keeps about players out of Supabase, locked so that only the owner can open it. pa-backup.timer runs it every night (docs/pa/HOSTING.md, "Backups").
# Two files a day: game (progress, friends, blocks, reports, closed accounts) and signin (which sign-in at Google, Discord and others is which account).
# Nothing is ever written to the disk unlocked, and old copies are only thrown away after a new one worked.
set -euo pipefail; umask 077
here=${PA_DIR:-/opt/pa-vacation}; dir=${BACKUP_DIR:-$here/backups}; keep=${BACKUP_DAYS:-30}
set -a; . "$here/backup.env"; set +a
: "${PGHOST:?fill in backup.env}" "${PGUSER:?fill in backup.env}" "${PGPASSWORD:?fill in backup.env}" "${BACKUP_KEY:?fill in backup.env}"
export PGPORT="${PGPORT:-5432}" PGDATABASE="${PGDATABASE:-postgres}" PGSSLMODE="${PGSSLMODE:-require}"
case $BACKUP_KEY in age1*) ;; *) echo "BACKUP_KEY must be the public key: it starts with age1" >&2; exit 1;; esac
# Postgres's own tool, the same version Supabase runs. PG_DUMP is for the tests.
dump() { if [ -n "${PG_DUMP:-}" ]; then "$PG_DUMP" "$@"; else docker run --rm -e PGHOST -e PGPORT -e PGUSER -e PGPASSWORD -e PGDATABASE -e PGSSLMODE "${PG_IMAGE:-postgres:17-alpine}" pg_dump "$@"; fi; }
mkdir -p "$dir"; now=$(date -u +%Y-%m-%dT%H%M%SZ); trap 'rm -f "$dir"/*.part' EXIT
save() { local to="$dir/$now-$1.sql.gz.age"; shift; dump --data-only --no-owner --no-privileges "$@" | gzip | age -r "$BACKUP_KEY" -o "$to.part"; mv "$to.part" "$to"; }
save game --table='public.pa_*'
save signin --table=auth.users --table=auth.identities
# Without accounts, what the server remembers is in files: they are copied when there are any.
if [ -d "$here/data" ]; then tar -C "$here" -czf - data | age -r "$BACKUP_KEY" -o "$dir/$now-files.tar.gz.age.part"; mv "$dir/$now-files.tar.gz.age.part" "$dir/$now-files.tar.gz.age"; fi
find "$dir" -name '*.age' -mtime "+$((keep - 1))" -delete
echo "Backed up $now: $(du -ch "$dir/$now"-* | tail -1 | cut -f1), $(find "$dir" -name '*-game.sql.gz.age' | wc -l) days kept"
