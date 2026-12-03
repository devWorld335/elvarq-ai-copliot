#!/usr/bin/env bash
# Creates the copilot Postgres role and database(s) and writes DATABASE_URL into .env. Safe to re-run.
# Usage: bash deploy/setup-db.sh [extra_db_name ...]
set -euo pipefail

APP_DIR=/workspace_m/project/copilot
ENV_FILE="$APP_DIR/.env"
ROLE=copilot

touch "$ENV_FILE"
chmod 600 "$ENV_FILE"

if ! grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  PASSWORD=$(openssl rand -hex 24)
  if sudo -u postgres psql -Atc "select 1 from pg_roles where rolname = '$ROLE'" | grep -q 1; then
    sudo -u postgres psql -qc "alter role $ROLE with login password '$PASSWORD'"
  else
    sudo -u postgres psql -qc "create role $ROLE with login password '$PASSWORD'"
  fi
  echo "DATABASE_URL=postgres://$ROLE:$PASSWORD@127.0.0.1:5432/copilot" >> "$ENV_FILE"
fi

for DB in copilot "$@"; do
  if ! sudo -u postgres psql -Atc "select 1 from pg_database where datname = '$DB'" | grep -q 1; then
    sudo -u postgres createdb -O "$ROLE" "$DB"
    echo "created database $DB"
  fi
done

grep -q '^APP_ORIGIN=' "$ENV_FILE" || echo "APP_ORIGIN=https://copilot.45.61.176.188.sslip.io" >> "$ENV_FILE"
echo "env keys: $(cut -d= -f1 "$ENV_FILE" | paste -sd ' ' -)"
