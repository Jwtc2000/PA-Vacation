#!/bin/bash
# Tells the owner when the nightly backup has stopped, whatever the reason: it failed, it was never turned on again, or it wrote nothing. pa-backup-check.timer runs it half an hour after each backup.
# It speaks through ALERT_WEBHOOK in .env, the same address that hears of new reports, and says nothing about anybody. `backup-check.sh --test` sends a message to see that it arrives.
set -euo pipefail
here=${PA_DIR:-/opt/pa-vacation}; dir=${BACKUP_DIR:-$here/backups}; hours=${BACKUP_LATE:-26}
hook=$(sed -n 's/^ALERT_WEBHOOK=//p' "$here/.env" 2>/dev/null | tail -1 | tr -d "\"' \r")
tell() {
  echo "$1"; case $hook in https://*) ;; *) echo "ALERT_WEBHOOK is not set in .env, so nobody was told" >&2; return 1;; esac
  # The address is a secret, so it goes in through standard input and never shows in the list of programs.
  printf 'url = "%s"\n' "$hook" | ${CURL:-curl} -fsS -m 20 --retry 3 -o /dev/null -H 'Content-Type: application/json' -d "{\"content\":\"$1\",\"text\":\"$1\"}" -K -
}
if [ "${1:-}" = --test ]; then tell "Strait Up: this is a test. Backup warnings will arrive here."; exit; fi
# Small files are no backups: even an empty database is locked into more than 200 bytes.
for what in game signin; do
  if [ -z "$(find "$dir" -name "*-$what.sql.gz.age" -size +200c -mmin "-$((hours * 60))" -print -quit 2>/dev/null)" ]; then
    tell "Strait Up: no $what backup in the last $hours hours. On the server, look at: journalctl -u pa-backup -n 30"; exit 1
  fi
done
echo "Backups are up to date"
