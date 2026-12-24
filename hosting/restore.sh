#!/bin/bash
# Puts a backup back. Run it on your own computer, where the key is, never on the server.
#   PGHOST=... PGUSER=... PGPASSWORD=... bash restore.sh key.txt 2026-12-24T103000Z-game.sql.gz.age
# game:   replaces all progress, friends, blocks, reports and closures with the ones in the backup. People who deleted their account since then stay deleted.
# signin: only for a new, empty Supabase project, and before game: brings back who is who, so a Google or Discord sign-in finds its old account.
# Everything happens in one step: if anything goes wrong the database is left as it was.
set -euo pipefail; key=${1:?key file}; file=${2:?backup file}
export PGPORT="${PGPORT:-5432}" PGDATABASE="${PGDATABASE:-postgres}" PGSSLMODE="${PGSSLMODE:-require}"; : "${PGHOST:?set PGHOST}"
tmp=$(mktemp -d); chmod 700 "$tmp"; trap 'rm -rf "$tmp"' EXIT; age -d -i "$key" "$file" | gzip -d > "$tmp/data.sql"
grep -q 'PostgreSQL database dump complete' "$tmp/data.sql" || { echo "This backup is not whole. Use another one." >&2; exit 1; }
if [ "${3:-}" != --yes ]; then read -rp "Put $(basename "$file") into $PGHOST as $PGUSER? Type yes: " a; [ "$a" = yes ] || exit 1; fi
case $file in
  *-game.sql.gz.age) cat > "$tmp/before.sql" <<'SQL'
set session_replication_role = replica;
do $$ declare t text; begin for t in select format('%I.%I', schemaname, tablename) from pg_tables where schemaname = 'public' and tablename like 'pa\_%' loop execute 'delete from ' || t; end loop; end $$;
SQL
    cat > "$tmp/after.sql" <<'SQL'
set session_replication_role = origin;
delete from public.pa_accounts a where not exists (select from auth.users u where u.id = a.id);
delete from public.pa_friends f where exists (select from unnest(array[f.key, f.other]) k where k like 'u:%' and not exists (select from auth.users u where 'u:' || u.id = k));
delete from public.pa_blocks f where exists (select from unnest(array[f.key, f.other]) k where k like 'u:%' and not exists (select from auth.users u where 'u:' || u.id = k));
delete from public.pa_reports r where r.by_key like 'u:%' and not exists (select from auth.users u where 'u:' || u.id = r.by_key);
SQL
    ;;
  *-signin.sql.gz.age) echo "do \$\$ begin if exists (select from auth.users) then raise exception 'This project already has players. signin is only for a new, empty one.'; end if; end \$\$; set session_replication_role = replica;" > "$tmp/before.sql"; echo 'set session_replication_role = origin;' > "$tmp/after.sql";;
  *) echo "The file's name must end in -game.sql.gz.age or -signin.sql.gz.age" >&2; exit 1;;
esac
"${PSQL:-psql}" -X -q -v ON_ERROR_STOP=1 --single-transaction -f "$tmp/before.sql" -f "$tmp/data.sql" -f "$tmp/after.sql" > /dev/null
echo "Done."
