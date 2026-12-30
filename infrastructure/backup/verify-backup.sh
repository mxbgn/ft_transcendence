#!/usr/bin/env sh
set -eu

DUMP_PATH="${1:?Usage: $0 /backups/<file>.dump}"
DUMP_FILE="/backups/$(basename "$DUMP_PATH")"
TMP_DB="verify_restore_$$"

db_exec() {
  docker compose exec -T -e TMP_DB="$TMP_DB" db sh -eu -c '
    export PGPASSWORD="$POSTGRES_PASSWORD"
    '"$1"'
  '
}

cleanup() {
  db_exec '
    psql -h 127.0.0.1 -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
      -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '\''$TMP_DB'\'' AND pid <> pg_backend_pid();" \
      -c "DROP DATABASE IF EXISTS \"$TMP_DB\";"
  ' >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "Verifying $DUMP_FILE in $TMP_DB..."

db_exec 'psql -h 127.0.0.1 -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$TMP_DB\";"' >/dev/null

docker compose exec -T backup cat "$DUMP_FILE" | db_exec 'pg_restore -h 127.0.0.1 -U "$POSTGRES_USER" -d "$TMP_DB" --exit-on-error --no-owner --no-privileges'

TABLES="$(db_exec 'psql -h 127.0.0.1 -U "$POSTGRES_USER" -d "$TMP_DB" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = '\''public'\'';"' | tr -d '[:space:]')"
echo "PASS: $TABLES public tables restored (temp DB will be dropped)"
