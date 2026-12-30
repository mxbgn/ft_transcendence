#!/usr/bin/env sh
set -eu

DUMP_PATH="${1:-}"
: "${DUMP_PATH:?Usage: $0 /backups/<file>.dump}"

TMP_DB="verify_restore_$$"

cleanup() {
  docker compose exec -T db sh -eu -c '
    export PGPASSWORD="$POSTGRES_PASSWORD"
    psql -h 127.0.0.1 -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
      -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '\''$1'\'' AND pid <> pg_backend_pid();" \
      -c "DROP DATABASE IF EXISTS \"'"$1"'\";"
  ' verify "$TMP_DB" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker compose exec -T db sh -eu -c '
  export PGPASSWORD="$POSTGRES_PASSWORD"
  psql -h 127.0.0.1 -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 \
    -c "CREATE DATABASE \"'"$1"'\";"
  pg_restore -h 127.0.0.1 -U "$POSTGRES_USER" -d "$1" \
    --exit-on-error --no-owner --no-privileges "$2"
  psql -h 127.0.0.1 -U "$POSTGRES_USER" -d "$1" -tAc \
    "SELECT count(*) FROM information_schema.tables WHERE table_schema = '\''public'\'';"
' verify "$TMP_DB" "$DUMP_PATH"
