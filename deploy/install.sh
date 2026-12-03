#!/usr/bin/env bash
# Run on the VPS from the unpacked release directory. Safe to re-run.
set -euo pipefail

APP_DIR=/workspace_m/project/copilot
NODE=/opt/node22/bin
CADDYFILE=/etc/caddy/Caddyfile
SITE=copilot.45.61.176.188.sslip.io

cd "$APP_DIR"
bash deploy/setup-node.sh

PATH="$NODE:$PATH" npm ci --omit=dev --no-audit --no-fund

if pm2 describe copilot >/dev/null 2>&1; then
  pm2 reload deploy/ecosystem.config.cjs --update-env
else
  pm2 start deploy/ecosystem.config.cjs
fi
pm2 save

if ! grep -q "^$SITE" "$CADDYFILE"; then
  BACKUP="$CADDYFILE.bak.$(date +%Y%m%d%H%M%S)"
  cp "$CADDYFILE" "$BACKUP"
  printf '\n' >> "$CADDYFILE"
  cat deploy/Caddyfile.snippet >> "$CADDYFILE"
  if ! caddy validate --config "$CADDYFILE" --adapter caddyfile; then
    cp "$BACKUP" "$CADDYFILE"
    echo "caddy config invalid; restored $BACKUP" >&2
    exit 1
  fi
  systemctl reload caddy
fi

sleep 2
curl -fsS http://127.0.0.1:7732/api/health && echo
