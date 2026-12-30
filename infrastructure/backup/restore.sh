#!/usr/bin/env sh
set -eu

DUMP_PATH="${1:?Usage: $0 /backups/<file>.dump}"
DUMP_FILE="/backups/$(basename "$DUMP_PATH")"

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/../../compose.yaml"
APP_SERVICES="backend frontend nginx"

DB_CONTAINER="ft_transcendence_db"
BACKUP_CONTAINER="ft_transcendence_backup"

eval "$(docker exec "$DB_CONTAINER" sh -c '
  printf "DB_NAME=%s DB_USER=%s DB_PASS=%s\n" "$POSTGRES_DB" "$POSTGRES_USER" "$POSTGRES_PASSWORD"
')"
VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/backups"}}{{.Name}}{{end}}{{end}}' "$BACKUP_CONTAINER")"
: "${VOLUME:?Could not find /backups volume on $BACKUP_CONTAINER}"

docker compose -f "$COMPOSE_FILE" stop $APP_SERVICES

if ! docker run --rm \
  --network "container:${DB_CONTAINER}" \
  -v "${VOLUME}:/backups:ro" \
  -e PGPASSWORD="$DB_PASS" \
  -e PGHOST="127.0.0.1" \
  -e PGUSER="$DB_USER" \
  -e PGDATABASE="$DB_NAME" \
  postgres:17-alpine \
  sh -eu -c '
    psql -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
    pg_restore --no-owner --no-privileges "$1"
  ' _ "$DUMP_FILE"; then
  printf 'Restore failed. DB may be partially modified; %s stay stopped.\n' "$APP_SERVICES" >&2
  printf 'Inspect logs, then run: docker compose -f %s up -d %s\n' "$COMPOSE_FILE" "$APP_SERVICES" >&2
  exit 1
fi

docker compose -f "$COMPOSE_FILE" up -d $APP_SERVICES
