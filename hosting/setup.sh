#!/bin/sh
# Prepares a new Ubuntu 24.04 server for PA-Vacation. Run once, as root, from a copy of this folder. It does not start the game.
set -eu
[ "$(id -u)" = 0 ] || { echo "Run this as root" >&2; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2 unattended-upgrades ufw age curl openssl
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
systemctl enable --now docker unattended-upgrades
mkdir -p /opt/pa-vacation
install -d -o 1000 -g 1000 -m 700 /opt/pa-vacation/data # the game runs as user 1000 inside its container
cp "$here/compose.yaml" "$here/Caddyfile" /opt/pa-vacation/
install -m 700 "$here/backup.sh" "$here/backup-check.sh" /opt/pa-vacation/
[ -f /opt/pa-vacation/backup.env ] || install -m 600 "$here/backup.env.example" /opt/pa-vacation/backup.env
if [ ! -f /opt/pa-vacation/.env ]; then
  install -m 600 "$here/env.example" /opt/pa-vacation/.env
  sed -i "s/^OWNER_TOKEN=$/OWNER_TOKEN=$(openssl rand -hex 24)/; s/^ADDRESS_KEY=$/ADDRESS_KEY=$(openssl rand -hex 32)/" /opt/pa-vacation/.env
fi

# Signing in to the server takes a key: passwords get guessed at all day. Only when a key is there, so that nobody is locked out.
if grep -qE '^[^#]*(ssh-|ecdsa-)' /root/.ssh/authorized_keys 2>/dev/null; then
  echo 'PasswordAuthentication no
KbdInteractiveAuthentication no' > /etc/ssh/sshd_config.d/00-pa-keys-only.conf
  sshd -t && systemctl reload ssh || { rm /etc/ssh/sshd_config.d/00-pa-keys-only.conf; echo "Could not turn off password sign-in: do it by hand" >&2; }
else
  echo "WARNING: no SSH key in /root/.ssh/authorized_keys, so passwords still work. Add a key and run this again." >&2
fi

# Looks for a newly published version every ten minutes. Off until: systemctl enable --now pa-update.timer
cat > /etc/systemd/system/pa-update.service <<'END'
[Unit]
Description=Update PA-Vacation, and Caddy in front of it
After=docker.service network-online.target
Wants=network-online.target
[Service]
Type=oneshot
WorkingDirectory=/opt/pa-vacation
ExecStart=/usr/bin/docker compose pull --quiet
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
# Warns the owner when no backup came. Off until: systemctl enable --now pa-backup-check.timer
cat > /etc/systemd/system/pa-backup-check.service <<'END'
[Unit]
Description=Warn when PA-Vacation accounts were not backed up
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/opt/pa-vacation/backup-check.sh
END
cat > /etc/systemd/system/pa-backup-check.timer <<'END'
[Unit]
Description=Look every day whether PA-Vacation accounts were backed up
[Timer]
OnCalendar=*-*-* 12:00:00 UTC
Persistent=true
[Install]
WantedBy=timers.target
END
systemctl daemon-reload
echo "Ready. Fill in /opt/pa-vacation/.env, then follow docs/pa/HOSTING.md."
