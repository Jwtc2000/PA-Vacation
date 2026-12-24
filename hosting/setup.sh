#!/bin/sh
# Prepares a new Ubuntu 24.04 server for PA-Vacation. Run once, as root, from a copy of this folder. It does not start the game.
set -eu
[ "$(id -u)" = 0 ] || { echo "Run this as root" >&2; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2 unattended-upgrades ufw age
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
systemctl enable --now docker unattended-upgrades
mkdir -p /opt/pa-vacation
install -d -o 1000 -g 1000 -m 700 /opt/pa-vacation/data # the game runs as user 1000 inside its container
cp "$here/compose.yaml" "$here/Caddyfile" /opt/pa-vacation/
install -m 700 "$here/backup.sh" /opt/pa-vacation/
[ -f /opt/pa-vacation/backup.env ] || install -m 600 "$here/backup.env.example" /opt/pa-vacation/backup.env
[ -f /opt/pa-vacation/.env ] || install -m 600 "$here/env.example" /opt/pa-vacation/.env

# Looks for a newly published version every ten minutes. Off until: systemctl enable --now pa-update.timer
cat > /etc/systemd/system/pa-update.service <<'END'
[Unit]
Description=Update PA-Vacation
After=docker.service network-online.target
Wants=network-online.target
[Service]
Type=oneshot
WorkingDirectory=/opt/pa-vacation
ExecStart=/usr/bin/docker compose pull --quiet game
ExecStart=/usr/bin/docker compose up -d
ExecStart=/usr/bin/docker image prune -f
END
cat > /etc/systemd/system/pa-update.timer <<'END'
[Unit]
Description=Look for a new PA-Vacation version
[Timer]
OnBootSec=2min
OnUnitActiveSec=10min
[Install]
WantedBy=timers.target
END
# Backs up the players' accounts every night. Off until: systemctl enable --now pa-backup.timer
cat > /etc/systemd/system/pa-backup.service <<'END'
[Unit]
Description=Back up PA-Vacation accounts
After=docker.service network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/opt/pa-vacation/backup.sh
END
cat > /etc/systemd/system/pa-backup.timer <<'END'
[Unit]
Description=Back up PA-Vacation accounts every night
[Timer]
OnCalendar=*-*-* 11:30:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
END
systemctl daemon-reload
echo "Ready. Fill in /opt/pa-vacation/.env, then follow docs/pa/HOSTING.md."
