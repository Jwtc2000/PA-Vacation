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
# The key only keeps others from reading a backup: a server that was broken into could lock a file of its own making with it. psql would run any command in there on
# this computer, so nothing but the rows of our own tables, and the few settings pg_dump writes around them, may be inside.
case $file in *-signin.*) tables='auth[.](users|identities)';; *) tables='public[.]pa_[a-z_]+';; esac
[ "$(LC_ALL=C tr -dc '\000' < "$tmp/data.sql" | wc -c)" -eq 0 ] && LC_ALL=C awk -v start="^COPY $tables [(][a-z0-9_\", ]+[)] FROM stdin;\$" '
  rows { if ($0 == "\\.") rows = 0; else if ($0 ~ /^\\[.]\r/) { bad = 1; exit }; next }
  $0 ~ start { rows = 1; next }
  /^$/ || /^--[^\r\\]*$/ || /^SET [a-z_]+ = ([a-zA-Z0-9_]+|\047[a-zA-Z0-9_-]*\047);$/ || $0 == "SELECT pg_catalog.set_config(\047search_path\047, \047\047, false);" || /^\\(un)?restrict [a-zA-Z0-9]+$/ { next }
  { bad = 1; exit }
  END { exit bad || rows }' "$tmp/data.sql" || { echo "This backup holds something other than players' data, so it was not used. The server may have been broken into." >&2; exit 1; }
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
update public.pa_reports r set by_key = 'gone', body = jsonb_set(body, '{by}', '"gone"') where r.by_key like 'u:%' and (hold_till is null or hold_till < now()) and not exists (select from auth.users u where 'u:' || u.id = r.by_key);
delete from public.pa_marks m where m.key like 'u:%' and not exists (select from auth.users u where 'u:' || u.id = m.key);
SQL
    ;;
  *-signin.sql.gz.age) echo "do \$\$ begin if exists (select from auth.users) then raise exception 'This project already has players. signin is only for a new, empty one.'; end if; end \$\$; set session_replication_role = replica;" > "$tmp/before.sql"; echo 'set session_replication_role = origin;' > "$tmp/after.sql";;
  *) echo "The file's name must end in -game.sql.gz.age or -signin.sql.gz.age" >&2; exit 1;;
esac
"${PSQL:-psql}" -X -q -v ON_ERROR_STOP=1 --single-transaction -f "$tmp/before.sql" -f "$tmp/data.sql" -f "$tmp/after.sql" > /dev/null
echo "Done."
